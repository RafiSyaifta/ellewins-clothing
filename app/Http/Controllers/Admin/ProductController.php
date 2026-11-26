<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProductRequest;
use App\Http\Requests\UpdateProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Services\CatalogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ProductController extends Controller
{
    public function __construct(private readonly CatalogService $catalog) {}

    public function index(Request $request): JsonResponse
    {
        $query = Product::query()
            ->with(['category', 'material', 'images', 'activeVariants'])
            ->orderByDesc('id');

        if ($request->filled('search')) {
            $like = '%'.$request->input('search').'%';
            $query->where(fn ($q) => $q->where('name', 'like', $like)->orWhere('slug', 'like', $like));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('category')) {
            $query->where('category_id', $request->input('category'));
        }

        return ProductResource::collection(
            $query->paginate(min(max((int) $request->input('per_page', 15), 1), 50))
        )->response();
    }

    public function store(StoreProductRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['slug'] = $this->uniqueSlug($data['slug'] ?? $data['name']);
        $data['is_featured'] ??= false;

        $product = Product::query()->create($data);
        $this->catalog->forgetCategoriesCache();

        return (new ProductResource($product->load(['category', 'material', 'images', 'activeVariants'])))->response()->setStatusCode(201);
    }

    public function show(Product $product): ProductResource
    {
        return new ProductResource($product->load(['category', 'material', 'images', 'activeVariants', 'sizeCharts.rows']));
    }

    public function update(UpdateProductRequest $request, Product $product): ProductResource
    {
        $data = $request->validated();

        if (array_key_exists('slug', $data)) {
            $data['slug'] = $this->uniqueSlug($data['slug'] ?: $product->name, $product->id);
        }

        $product->update($data);
        $this->catalog->forgetCategoriesCache();

        return new ProductResource($product->fresh()->load(['category', 'material', 'images', 'activeVariants', 'sizeCharts.rows']));
    }

    public function destroy(Product $product): JsonResponse
    {
        $product->delete();
        $this->catalog->forgetCategoriesCache();

        return response()->json(['message' => 'Produk dihapus.']);
    }

    private function uniqueSlug(string $value, ?int $ignoreId = null): string
    {
        $base = Str::slug($value) ?: 'produk';
        $slug = $base;
        $i = 2;

        while (Product::withTrashed()->where('slug', $slug)->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}
