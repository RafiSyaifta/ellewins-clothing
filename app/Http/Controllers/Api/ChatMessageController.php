<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SendChatMessageRequest;
use App\Http\Resources\ChatMessageResource;
use App\Http\Resources\ProductResource;
use App\Models\ChatSession;
use App\Services\ChatService;
use Illuminate\Http\JsonResponse;

class ChatMessageController extends Controller
{
    public function __construct(private readonly ChatService $chat) {}

    public function store(SendChatMessageRequest $request, string $uuid): JsonResponse
    {
        $session = ChatSession::query()->where('uuid', $uuid)->firstOrFail();

        $result = $this->chat->sendMessage($session, $request->string('content')->toString());

        return response()->json([
            'user_message' => new ChatMessageResource($result['user_message']),
            'assistant_message' => new ChatMessageResource($result['assistant_message']),
            'session_status' => $result['session']->status,
            'needs_handoff' => (bool) data_get($result['assistant_message']->metadata, 'needs_handoff', false),
            'products' => ProductResource::collection($result['products']),
        ]);
    }
}
