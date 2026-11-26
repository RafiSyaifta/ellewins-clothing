<?php

namespace App\Services\Ai;

use App\Models\KnowledgeArticle;
use App\Models\Product;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Pengambil konteks sederhana (RAG-lite): ambil produk & knowledge base
 * yang relevan dengan pertanyaan pelanggan untuk disuntikkan ke prompt AI.
 */
class KnowledgeRetriever
{
    /**
     * @return Collection<int, Product>
     */
    public function relevantProducts(string $query, int $limit = 6): Collection
    {
        $keywords = $this->keywords($query);

        $products = Product::query()
            ->active()
            ->with(['category', 'material', 'images', 'activeVariants', 'sizeCharts.rows'])
            ->when($keywords !== [], function ($q) use ($keywords): void {
                $q->where(function ($q) use ($keywords): void {
                    foreach ($keywords as $keyword) {
                        $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $keyword).'%';
                        $q->orWhere('name', 'like', $like)
                            ->orWhere('description', 'like', $like)
                            ->orWhereHas('category', fn ($c) => $c->where('name', 'like', $like))
                            ->orWhereHas('material', fn ($m) => $m->where('name', 'like', $like))
                            ->orWhereHas('activeVariants', fn ($v) => $v->where('color_name', 'like', $like));
                    }
                });
            })
            ->orderByDesc('is_featured')
            ->orderByDesc('id')
            ->limit($limit)
            ->get();

        // Jika pencarian keyword tidak menghasilkan apa-apa, ambil produk unggulan.
        if ($products->isEmpty()) {
            $products = Product::query()
                ->active()
                ->with(['category', 'material', 'images', 'activeVariants', 'sizeCharts.rows'])
                ->orderByDesc('is_featured')
                ->orderByDesc('id')
                ->limit($limit)
                ->get();
        }

        return $products;
    }

    /**
     * @return Collection<int, KnowledgeArticle>
     */
    public function relevantArticles(string $query, int $limit = 6): Collection
    {
        $keywords = $this->keywords($query);

        $articles = KnowledgeArticle::query()
            ->active()
            ->when($keywords !== [], function ($q) use ($keywords): void {
                $q->where(function ($q) use ($keywords): void {
                    foreach ($keywords as $keyword) {
                        $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $keyword).'%';
                        $q->orWhere('title', 'like', $like)
                            ->orWhere('summary', 'like', $like)
                            ->orWhere('content', 'like', $like);
                    }
                });
            })
            ->orderBy('sort_order')
            ->orderBy('id')
            ->limit($limit)
            ->get();

        // Selalu sertakan info toko & kebijakan inti sebagai konteks dasar.
        $always = KnowledgeArticle::query()
            ->active()
            ->whereIn('type', [KnowledgeArticle::TYPE_STORE_INFO, KnowledgeArticle::TYPE_POLICY])
            ->orderBy('sort_order')
            ->limit(8)
            ->get();

        return $articles->concat($always)->unique('id')->values();
    }

    /**
     * @return array<int, string>
     */
    private function keywords(string $query): array
    {
        $stopWords = ['apa', 'apakah', 'saya', 'aku', 'kak', 'dong', 'ya', 'yg', 'yang', 'dan', 'atau', 'untuk', 'dengan', 'dari', 'ini', 'itu', 'ada', 'nya', 'nih', 'sih', 'mau', 'ingin', 'bisa', 'tanya', 'halo', 'hai', 'hi', 'punya', 'kamu', 'kakak', 'minta', 'tolong'];

        $words = preg_split('/[^\p{L}\p{N}]+/u', Str::lower($query)) ?: [];

        return array_values(array_unique(array_filter(
            $words,
            fn (string $word): bool => mb_strlen($word) >= 3 && ! in_array($word, $stopWords, true) && ! is_numeric($word),
        )));
    }
}
