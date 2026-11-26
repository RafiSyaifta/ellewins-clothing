<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ChatSessionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'uuid' => $this->uuid,
            'customer_name' => $this->customer_name,
            'customer_contact' => $this->customer_contact,
            'channel' => $this->channel,
            'status' => $this->status,
            'handoff_reason' => $this->handoff_reason,
            'product_id' => $this->product_id,
            'context' => $this->context,
            'last_message_at' => $this->last_message_at,
            'messages' => ChatMessageResource::collection($this->whenLoaded('messages')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
