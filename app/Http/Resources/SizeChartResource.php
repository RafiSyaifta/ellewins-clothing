<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SizeChartResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'category_id' => $this->category_id,
            'product_id' => $this->product_id,
            'unit' => $this->unit,
            'rows' => SizeChartRowResource::collection($this->whenLoaded('rows')),
        ];
    }
}
