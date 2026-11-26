<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Services\CatalogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function __construct(private readonly CatalogService $catalog) {}

    public function index(Request $request): JsonResponse
    {
        $paginator = $this->catalog->products($request->only([
            'category', 'material', 'search', 'in_stock', 'featured', 'sort', 'per_page', 'page',
        ]));

        return ProductResource::collection($paginator)->response();
    }

    public function show(string $slug): ProductResource
    {
        return new ProductResource($this->catalog->findActiveBySlug($slug));
    }
}
