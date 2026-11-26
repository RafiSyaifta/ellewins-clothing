<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SizeChartRowResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'size' => $this->size,
            'chest_width' => $this->chest_width,
            'length' => $this->length,
            'recommendation' => $this->recommendation,
            'extra' => $this->extra,
            'sort_order' => $this->sort_order,
        ];
    }
}
