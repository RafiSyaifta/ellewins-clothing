<?php

namespace App\Services\Ai;

use App\Enums\QuestionCategory;
use App\Models\ChatMessage;
use App\Models\ChatSession;
use App\Models\Product;
use App\Services\StoreInfoService;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

/**
 * Asisten fashion virtual "Elle".
 *
 * Membangun prompt dengan konteks toko (produk, stok, size chart, bahan,
 * knowledge base, info toko), memanggil DeepSeek, lalu mem-parse balasan
 * terstruktur. Selalu ada fallback yang aman bila AI tidak tersedia.
 */
class ElleAssistantService
{
    public const NAME = 'Elle';

    public function __construct(
        private readonly DeepSeekClient $client,
        private readonly KnowledgeRetriever $retriever,
        private readonly StoreInfoService $storeInfo,
    ) {}

    public static function make(): self
    {
        return new self(
            DeepSeekClient::fromConfig(),
            new KnowledgeRetriever,
            new StoreInfoService,
        );
    }

    /**
     * Hasilkan balasan asisten untuk pesan pengguna.
     *
     * @param  array<int, array{role: string, content: string}>  $history
     * @return array{
     *     reply: string,
     *     category: string,
     *     category_label: string,
     *     needs_handoff: bool,
     *     products: array<int, int>,
     *     status: string,
     *     response_time_ms: int,
     *     model: string|null,
     *     usage: array<string, mixed>|null
     * }
     */
    public function reply(ChatSession $session, string $userMessage, array $history = []): array
    {
        $startedAt = microtime(true);
        $fallbackCategory = QuestionCategory::classify($userMessage);

        $contextProducts = $this->retriever->relevantProducts($userMessage);
        $contextArticles = $this->retriever->relevantArticles($userMessage);
        $storeInfo = $this->storeInfo->all();

        // Sertakan produk konteks sesi (mis. dari halaman detail) di urutan pertama.
        if ($session->product_id) {
            $contextProduct = Product::query()
                ->active()
                ->with(['category', 'material', 'images', 'activeVariants', 'sizeCharts.rows'])
                ->find($session->product_id);

            if ($contextProduct) {
                $contextProducts = $contextProducts->reject(fn ($p) => $p->id === $contextProduct->id)->prepend($contextProduct);
            }
        }

        $productIds = $contextProducts->pluck('id')->map(fn ($id) => (int) $id)->values()->all();

        if (! $this->client->isConfigured()) {
            return $this->fallbackResult(
                $this->offlineFallbackReply($userMessage, $contextProducts->first(), $storeInfo),
                $fallbackCategory,
                $productIds,
                $startedAt,
            );
        }

        try {
            $messages = $this->buildMessages($session, $userMessage, $history, $contextProducts, $contextArticles, $storeInfo);

            $response = $this->client->chat($messages, [
                'response_format' => ['type' => 'json_object'],
            ]);

            $rawContent = $this->client->extractContent($response);
            $parsed = $this->parseModelOutput($rawContent);

            $category = $this->resolveCategory($parsed['category'] ?? null, $fallbackCategory);
            $needsHandoff = (bool) ($parsed['needs_handoff'] ?? false) || $category->requiresHumanHandoff();
            $reply = trim((string) ($parsed['reply'] ?? ''));

            if ($reply === '') {
                $reply = $rawContent !== '' ? $rawContent : $this->offlineFallbackReply($userMessage, $contextProducts->first(), $storeInfo);
            }

            $referencedProducts = $this->resolveReferencedProducts($parsed, $productIds);

            return [
                'reply' => $reply,
                'category' => $category->value,
                'category_label' => $category->label(),
                'needs_handoff' => $needsHandoff,
                'products' => $referencedProducts,
                'status' => ChatMessage::STATUS_OK,
                'response_time_ms' => (int) round((microtime(true) - $startedAt) * 1000),
                'model' => $this->client->model(),
                'usage' => $response['usage'] ?? null,
            ];
        } catch (Throwable $e) {
            Log::warning('ElleAssistantService DeepSeek error', ['message' => $e->getMessage()]);

            return $this->fallbackResult(
                $this->offlineFallbackReply($userMessage, $contextProducts->first(), $storeInfo),
                $fallbackCategory,
                $productIds,
                $startedAt,
                ChatMessage::STATUS_FALLBACK,
            );
        }
    }

    /**
     * @param  array<int, array{role: string, content: string}>  $history
     * @param  iterable<int, Product>  $contextProducts
     * @param  iterable<int, \App\Models\KnowledgeArticle>  $contextArticles
     * @param  array<string, mixed>  $storeInfo
     * @return array<int, array{role: string, content: string}>
     */
    private function buildMessages(ChatSession $session, string $userMessage, array $history, iterable $contextProducts, iterable $contextArticles, array $storeInfo): array
    {
        $productsData = collect($contextProducts)->map(fn (Product $p): array => $this->productSnapshot($p))->values()->all();

        $articlesData = collect($contextArticles)->map(fn ($a): array => [
            'title' => $a->title,
            'type' => $a->type,
            'summary' => $a->summary,
            'content' => Str::limit($a->content, 1200),
        ])->values()->all();

        $system = $this->systemPrompt($storeInfo, $productsData, $articlesData, $session);

        $messages = [['role' => 'system', 'content' => $system]];

        // Riwayat percakapan (dipangkas agar tidak membengkak).
        foreach (array_slice($history, -10) as $turn) {
            $role = $turn['role'] === 'assistant' ? 'assistant' : 'user';
            $messages[] = ['role' => $role, 'content' => (string) $turn['content']];
        }

        $messages[] = ['role' => 'user', 'content' => $userMessage];

        return $messages;
    }

    /**
     * @param  array<string, mixed>  $storeInfo
     * @param  array<int, array<string, mixed>>  $productsData
     * @param  array<int, array<string, mixed>>  $articlesData
     */
    private function systemPrompt(array $storeInfo, array $productsData, array $articlesData, ChatSession $session): string
    {
        $storeJson = json_encode($storeInfo, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        $productsJson = json_encode($productsData, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        $articlesJson = json_encode($articlesData, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        $contextProduct = $session->product_id ? 'ID produk konteks sesi: '.$session->product_id.'.' : 'Tidak ada produk konteks.';

        $categories = collect(QuestionCategory::cases())
            ->map(fn (QuestionCategory $c): string => "{$c->value} {$c->label()} — {$c->description()}")
            ->implode("\n");

        return <<<PROMPT
Kamu adalah Elle, asisten fashion virtual toko Ellewins Clothing (Indonesia). Kamu membantu pelanggan menjawab pertanyaan tentang katalog, stok, harga, ukuran, bahan & perawatan, konsultasi gaya, dan info toko.

ATURAN KETAT:
1. Jawab dalam Bahasa Indonesia yang ramah, ringkas, dan sopan (panggil pelanggan "Kak"). Gunakan format Markdown seperlunya.
2. HANYA gunakan data yang diberikan di bagian DATA TOKO, PRODUK, dan KNOWLEDGE BASE. JANGAN mengarang harga, stok, ukuran, bahan, diskon, alamat, jam buka, atau nomor kontak. Jika data tidak tersedia, katakan jujur tidak tahu dan sarankan hubungi admin/WhatsApp toko.
3. Stok: sebut stok per ukuran/warna berdasarkan data varian. Jika stok 0 atau varian tidak ada, katakan habis. JANGAN menjanjikan restock kalau tidak ada data.
4. Rekomendasi ukuran: gunakan SIZE CHART dan tinggi/berat (TB/BB) bila pelanggan memberi. Jika data size chart kurang, sarankan pilih satu ukuran di atas bila ragu, dan tawarkan lihat size chart lengkap.
5. Bahan & perawatan: gunakan data bahan & instruksi perawatan produk; jangan mengarang.
6. Konsultasi gaya (K6): boleh beri saran berdasarkan katalog yang ada; jika tidak ada produk yang cocok, katakan jujur.
7. Transaksi/pemesanan (K8: pesanan, pembayaran, resi, retur, komplain, status pesanan): JANGAN memproses pesanan. Jawab singkat bahwa itu perlu admin, set needs_handoff=true, dan arahkan ke WhatsApp toko bila tersedia.
8. JANGAN meminta atau menyimpan data sensitif. Jangan memberi nasihat keuangan/medis.
9. Selalu kembalikan JSON VALID saja (tanpa teks di luar JSON).

KATEGORI PERTANYAAN (pilih satu kode):
{$categories}

FORMAT OUTPUT JSON:
{
  "reply": "jawaban untuk pelanggan (Markdown ringan boleh)",
  "category": "K1|K2|K3|K4|K5|K6|K7|K8",
  "needs_handoff": false,
  "products": [id_produk_yang_relevan, ...]
}
- "products": array ID numerik produk dari data PRODUK yang relevan disebutkan (boleh kosong).
- "needs_handoff": true hanya untuk K8 atau data yang tidak bisa kamu jawab dari data toko.

{$contextProduct}

=== DATA TOKO ===
{$storeJson}

=== PRODUK (relevan) ===
{$productsJson}

=== KNOWLEDGE BASE (relevan) ===
{$articlesJson}
PROMPT;
    }

    /**
     * @return array<string, mixed>
     */
    private function productSnapshot(Product $product): array
    {
        $sizeChart = $product->sizeCharts->first() ?? $product->category?->sizeCharts()->with('rows')->first();

        return [
            'id' => $product->id,
            'name' => $product->name,
            'slug' => $product->slug,
            'category' => $product->category?->name,
            'material' => $product->material?->name,
            'material_description' => $product->material?->description,
            'price' => $product->price,
            'price_formatted' => 'Rp'.number_format($product->price, 0, ',', '.'),
            'description' => Str::limit((string) $product->description, 600),
            'care_instructions' => $product->care_instructions ?: $product->material?->care_instructions,
            'total_stock' => $product->totalStock(),
            'colors' => $product->activeVariants->pluck('color_name')->filter()->unique()->values()->all(),
            'variants' => $product->activeVariants->map(fn ($v): array => [
                'color' => $v->color_name,
                'size' => $v->size,
                'stock' => $v->stock,
            ])->values()->all(),
            'size_chart' => $sizeChart ? [
                'name' => $sizeChart->name,
                'unit' => $sizeChart->unit,
                'rows' => $sizeChart->rows->map(fn ($r): array => [
                    'size' => $r->size,
                    'chest_width' => $r->chest_width,
                    'length' => $r->length,
                    'recommendation' => $r->recommendation,
                ])->values()->all(),
            ] : null,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function parseModelOutput(string $raw): array
    {
        $raw = trim($raw);

        // Buang pagar code fence ```json ... ``` bila ada.
        if (str_starts_with($raw, '```')) {
            $raw = preg_replace('/^```(json)?/i', '', $raw) ?? $raw;
            $raw = preg_replace('/```$/', '', trim($raw)) ?? $raw;
            $raw = trim($raw);
        }

        $decoded = json_decode($raw, true);

        if (is_array($decoded)) {
            return $decoded;
        }

        // Coba ekstrak objek JSON pertama di dalam teks.
        if (preg_match('/\{.*\}/s', $raw, $matches)) {
            $decoded = json_decode($matches[0], true);
            if (is_array($decoded)) {
                return $decoded;
            }
        }

        return ['reply' => $raw];
    }

    private function resolveCategory(?string $candidate, QuestionCategory $fallback): QuestionCategory
    {
        if ($candidate) {
            $candidate = strtoupper(trim($candidate));
            $match = QuestionCategory::tryFrom($candidate);
            if ($match) {
                return $match;
            }
        }

        return $fallback;
    }

    /**
     * @param  array<string, mixed>  $parsed
     * @param  array<int, int>  $knownProductIds
     * @return array<int, int>
     */
    private function resolveReferencedProducts(array $parsed, array $knownProductIds): array
    {
        $requested = $parsed['products'] ?? $parsed['product_ids'] ?? [];

        if (! is_array($requested)) {
            return [];
        }

        $ids = array_map(fn ($id) => (int) $id, $requested);

        return array_values(array_intersect($ids, $knownProductIds));
    }

    /**
     * @param  array<string, mixed>  $storeInfo
     */
    private function offlineFallbackReply(string $userMessage, ?Product $product, array $storeInfo): string
    {
        $wa = $storeInfo['whatsapp_url'] ?? null;

        $lines = [
            'Maaf Kak, asisten Elle sedang tidak bisa mengakses data lengkap saat ini.',
        ];

        if ($product) {
            $stock = $product->totalStock();
            $lines[] = "Untuk **{$product->name}**, harga **Rp".number_format($product->price, 0, ',', '.').'**, stok total **'.$stock.'** pcs. Lihat detail & ukuran di halaman produk ya, Kak.';
        }

        $lines[] = $wa
            ? "Kalau butuh bantuan langsung, silakan chat admin kami via WhatsApp: {$wa}."
            : 'Kalau butuh bantuan langsung, silakan hubungi admin toko ya, Kak.';

        return implode("\n\n", $lines);
    }

    /**
     * @param  array<int, int>  $productIds
     * @return array<string, mixed>
     */
    private function fallbackResult(string $reply, QuestionCategory $category, array $productIds, float $startedAt, string $status = ChatMessage::STATUS_FALLBACK): array
    {
        return [
            'reply' => $reply,
            'category' => $category->value,
            'category_label' => $category->label(),
            'needs_handoff' => $category->requiresHumanHandoff(),
            'products' => $productIds,
            'status' => $status,
            'response_time_ms' => (int) round((microtime(true) - $startedAt) * 1000),
            'model' => null,
            'usage' => null,
        ];
    }
}

