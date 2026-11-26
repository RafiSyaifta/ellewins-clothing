<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SubmitChatFeedbackRequest;
use App\Http\Resources\ChatFeedbackResource;
use App\Models\ChatFeedback;
use App\Models\ChatSession;
use Illuminate\Http\JsonResponse;

class ChatFeedbackController extends Controller
{
    public function store(SubmitChatFeedbackRequest $request, string $uuid): JsonResponse
    {
        $session = ChatSession::query()->where('uuid', $uuid)->firstOrFail();

        $feedback = ChatFeedback::query()->create([
            'chat_session_id' => $session->id,
            'chat_message_id' => $request->input('chat_message_id'),
            'rating' => $request->string('rating')->toString(),
            'comment' => $request->input('comment'),
        ]);

        return (new ChatFeedbackResource($feedback))->response()->setStatusCode(201);
    }
}
