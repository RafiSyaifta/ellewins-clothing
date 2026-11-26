<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CreateChatSessionRequest;
use App\Http\Resources\ChatSessionResource;
use App\Models\ChatSession;
use App\Services\ChatService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ChatSessionController extends Controller
{
    public function __construct(private readonly ChatService $chat) {}

    public function store(CreateChatSessionRequest $request): JsonResponse
    {
        $session = $this->chat->createSession($request->validated());

        return (new ChatSessionResource($session->load('messages')))->response()->setStatusCode(201);
    }

    public function show(string $uuid): ChatSessionResource
    {
        $session = ChatSession::query()->with('messages')->where('uuid', $uuid)->firstOrFail();

        return new ChatSessionResource($session);
    }

    public function handoff(string $uuid, Request $request): ChatSessionResource
    {
        $session = ChatSession::query()->where('uuid', $uuid)->firstOrFail();

        $session = $this->chat->requestHandoff($session, $request->string('reason')->toString() ?: null);

        return new ChatSessionResource($session);
    }
}
