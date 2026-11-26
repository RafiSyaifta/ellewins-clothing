<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProductVariantRequest;
use App\Http\Resources\ProductVariantResource;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Http\JsonResponse;

class ProductVariantController extends Controller
{
    public function index(Product $product): JsonResponse
    {
        return ProductVariantResource::collection(
            $product->variants()->orderBy('color_name')->orderBy('size')->get()
        )->response();
    }

    public function store(StoreProductVariantRequest $request, Product $product): JsonResponse
    {
        $variant = $product->variants()->create([
            ...$request->validated(),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return (new ProductVariantResource($variant))->response()->setStatusCode(201);
    }

    public function update(StoreProductVariantRequest $request, Product $product, ProductVariant $variant): ProductVariantResource
    {
        abort_unless($variant->product_id === $product->id, 404);

        $variant->update([
            ...$request->validated(),
            'is_active' => $request->boolean('is_active', $variant->is_active),
        ]);

        return new ProductVariantResource($variant->fresh());
    }

    public function destroy(Product $product, ProductVariant $variant): JsonResponse
    {
        abort_unless($variant->product_id === $product->id, 404);

        $variant->delete();

        return response()->json(['message' => 'Varian dihapus.']);
    }
}
