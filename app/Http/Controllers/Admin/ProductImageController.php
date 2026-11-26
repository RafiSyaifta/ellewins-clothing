<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductImageResource;
use App\Models\Product;
use App\Models\ProductImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProductImageController extends Controller
{
    public function index(Product $product): JsonResponse
    {
        return ProductImageResource::collection($product->images)->response();
    }

    public function store(Request $request, Product $product): JsonResponse
    {
        $data = $request->validate([
            'image' => ['nullable', 'image', 'max:5120'],
            'path' => ['nullable', 'string', 'max:2048'],
            'alt' => ['nullable', 'string', 'max:255'],
            'is_primary' => ['boolean'],
        ]);

        $path = $data['path'] ?? null;

        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('products', 'public');
        }

        if (! $path) {
            return response()->json(['message' => 'Sertakan file gambar atau URL/path.', 'errors' => ['image' => ['Gambar wajib.']]], 422);
        }

        $image = $product->images()->create([
            'path' => $path,
            'alt' => $data['alt'] ?? $product->name,
            'sort_order' => (int) $product->images()->max('sort_order') + 1,
            'is_primary' => (bool) ($data['is_primary'] ?? false),
        ]);

        if ($image->is_primary) {
            $product->images()->whereKeyNot($image->id)->update(['is_primary' => false]);
        }

        return (new ProductImageResource($image))->response()->setStatusCode(201);
    }

    public function update(Request $request, Product $product, ProductImage $image): ProductImageResource
    {
        abort_unless($image->product_id === $product->id, 404);

        $data = $request->validate([
            'alt' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_primary' => ['boolean'],
        ]);

        $image->update($data);

        if ($request->boolean('is_primary')) {
            $product->images()->whereKeyNot($image->id)->update(['is_primary' => false]);
        }

        return new ProductImageResource($image->fresh());
    }

    public function destroy(Product $product, ProductImage $image): JsonResponse
    {
        abort_unless($image->product_id === $product->id, 404);

        // Hapus file fisik bila tersimpan di disk public (bukan URL eksternal).
        if (! str_starts_with($image->path, 'http')) {
            Storage::disk('public')->delete($image->path);
        }

        $image->delete();

        return response()->json(['message' => 'Gambar dihapus.']);
    }
}
