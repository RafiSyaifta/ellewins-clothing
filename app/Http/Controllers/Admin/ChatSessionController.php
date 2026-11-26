<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ChatMessageResource;
use App\Http\Resources\ChatSessionResource;
use App\Models\ChatSession;
use App\Services\ChatService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ChatSessionController extends Controller
{
    public function __construct(private readonly ChatService $chat) {}

    public function index(Request $request): JsonResponse
    {
        $query = ChatSession::query()->with('messages')->orderByDesc('last_message_at')->orderByDesc('id');

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('category')) {
            $query->whereHas('messages', fn ($q) => $q->where('role', 'user')->where('category', $request->input('category')));
        }

        return ChatSessionResource::collection(
            $query->paginate(min(max((int) $request->input('per_page', 20), 1), 50))
        )->response();
    }

    public function show(string $uuid): ChatSessionResource
    {
        return new ChatSessionResource(ChatSession::query()->with('messages', 'feedback')->where('uuid', $uuid)->firstOrFail());
    }

    public function update(Request $request, string $uuid): ChatSessionResource
    {
        $session = ChatSession::query()->where('uuid', $uuid)->firstOrFail();

        $data = $request->validate([
            'status' => ['sometimes', Rule::in([ChatSession::STATUS_AI, ChatSession::STATUS_WAITING_ADMIN, ChatSession::STATUS_ADMIN, ChatSession::STATUS_CLOSED])],
            'customer_name' => ['nullable', 'string', 'max:120'],
            'customer_contact' => ['nullable', 'string', 'max:120'],
            'handoff_reason' => ['nullable', 'string', 'max:255'],
        ]);

        $session->update($data);

        return new ChatSessionResource($session->fresh()->load('messages'));
    }

    public function replyAsAdmin(Request $request, string $uuid): JsonResponse
    {
        $session = ChatSession::query()->where('uuid', $uuid)->firstOrFail();

        $data = $request->validate(['content' => ['required', 'string', 'max:4000']]);

        $message = $this->chat->replyAsAdmin($session, $data['content']);

        return (new ChatMessageResource($message))->response()->setStatusCode(201);
    }
}
