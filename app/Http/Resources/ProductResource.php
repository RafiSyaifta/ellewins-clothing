<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'care_instructions' => $this->care_instructions,
            'price' => $this->price,
            'price_formatted' => 'Rp'.number_format($this->price, 0, ',', '.'),
            'status' => $this->status,
            'is_featured' => $this->is_featured,
            'category' => new CategoryResource($this->whenLoaded('category')),
            'material' => new MaterialResource($this->whenLoaded('material')),
            'images' => ProductImageResource::collection($this->whenLoaded('images')),
            'variants' => ProductVariantResource::collection($this->whenLoaded('variants')),
            'size_charts' => SizeChartResource::collection($this->whenLoaded('sizeCharts')),
            'total_stock' => $this->when(isset($this->total_stock) || $this->relationLoaded('activeVariants') || $this->relationLoaded('variants'), fn () => $this->totalStock()),
            'is_in_stock' => $this->when(isset($this->total_stock) || $this->relationLoaded('activeVariants') || $this->relationLoaded('variants'), fn () => $this->isInStock()),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
