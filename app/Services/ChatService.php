<?php

namespace App\Services;

use App\Models\ChatMessage;
use App\Models\ChatSession;
use App\Models\Product;
use App\Services\Ai\ElleAssistantService;
use Illuminate\Support\Facades\DB;

class ChatService
{
    public function __construct(private readonly ElleAssistantService $assistant) {}

    public static function make(): self
    {
        return new self(ElleAssistantService::make());
    }

    public function createSession(array $attributes = []): ChatSession
    {
        return ChatSession::query()->create([
            'customer_name' => $attributes['customer_name'] ?? null,
            'customer_contact' => $attributes['customer_contact'] ?? null,
            'channel' => $attributes['channel'] ?? 'web',
            'status' => ChatSession::STATUS_AI,
            'product_id' => $attributes['product_id'] ?? null,
            'context' => $attributes['context'] ?? null,
        ]);
    }

    /**
     * Catat pesan user, minta balasan AI, catat balasan, perbarui sesi.
     *
     * @return array{user_message: ChatMessage, assistant_message: ChatMessage, session: ChatSession, products: array<int, Product>}
     */
    public function sendMessage(ChatSession $session, string $content): array
    {
        return DB::transaction(function () use ($session, $content): array {
            $history = $session->messages()
                ->whereIn('role', [ChatMessage::ROLE_USER, ChatMessage::ROLE_ASSISTANT, ChatMessage::ROLE_ADMIN])
                ->get(['role', 'content'])
                ->map(fn (ChatMessage $m): array => [
                    'role' => $m->role === ChatMessage::ROLE_USER ? 'user' : 'assistant',
                    'content' => $m->content,
                ])
                ->all();

            $userMessage = $session->messages()->create([
                'role' => ChatMessage::ROLE_USER,
                'content' => $content,
            ]);

            $result = $this->assistant->reply($session, $content, $history);

            $assistantMessage = $session->messages()->create([
                'role' => ChatMessage::ROLE_ASSISTANT,
                'content' => $result['reply'],
                'category' => $result['category'],
                'response_time_ms' => $result['response_time_ms'],
                'status' => $result['status'],
                'metadata' => [
                    'category_label' => $result['category_label'],
                    'needs_handoff' => $result['needs_handoff'],
                    'model' => $result['model'],
                    'usage' => $result['usage'],
                    'product_ids' => $result['products'],
                ],
            ]);

            // Kategori pertanyaan disimpan pada pesan user untuk analitik (distribusi K1..K8).
            $userMessage->update(['category' => $result['category']]);

            // Alihkan ke admin bila diperlukan.
            if ($result['needs_handoff'] && $session->status === ChatSession::STATUS_AI) {
                $session->update([
                    'status' => ChatSession::STATUS_WAITING_ADMIN,
                    'handoff_reason' => $result['category_label'],
                ]);
            }

            $session->update(['last_message_at' => now()]);

            $products = Product::query()
                ->active()
                ->with(['category', 'material', 'images', 'activeVariants'])
                ->whereIn('id', $result['products'])
                ->get();

            return [
                'user_message' => $userMessage->fresh(),
                'assistant_message' => $assistantMessage,
                'session' => $session->fresh(),
                'products' => $products->all(),
            ];
        });
    }

    public function requestHandoff(ChatSession $session, ?string $reason = null): ChatSession
    {
        $session->update([
            'status' => ChatSession::STATUS_WAITING_ADMIN,
            'handoff_reason' => $reason,
        ]);

        return $session->fresh();
    }

    public function replyAsAdmin(ChatSession $session, string $content): ChatMessage
    {
        $message = $session->messages()->create([
            'role' => ChatMessage::ROLE_ADMIN,
            'content' => $content,
        ]);

        $session->update([
            'status' => ChatSession::STATUS_ADMIN,
            'last_message_at' => now(),
        ]);

        return $message;
    }
}
