<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ChatMessageResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'chat_session_id' => $this->chat_session_id,
            'role' => $this->role,
            'content' => $this->content,
            'category' => $this->category,
            'metadata' => $this->metadata,
            'response_time_ms' => $this->response_time_ms,
            'status' => $this->status,
            'created_at' => $this->created_at,
        ];
    }
}
