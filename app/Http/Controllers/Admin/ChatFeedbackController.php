<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ChatFeedbackResource;
use App\Models\ChatFeedback;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ChatFeedbackController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = ChatFeedback::query()->orderByDesc('id');

        if ($request->filled('rating')) {
            $query->where('rating', $request->input('rating'));
        }

        return ChatFeedbackResource::collection($query->paginate(20))->response();
    }
}
