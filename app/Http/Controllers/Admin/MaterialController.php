<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMaterialRequest;
use App\Http\Resources\MaterialResource;
use App\Models\Material;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class MaterialController extends Controller
{
    public function index(): JsonResponse
    {
        return MaterialResource::collection(Material::query()->orderBy('name')->get())->response();
    }

    public function store(StoreMaterialRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['slug'] = $this->uniqueSlug($data['slug'] ?? $data['name']);
        $data['is_active'] ??= true;

        $material = Material::query()->create($data);

        return (new MaterialResource($material))->response()->setStatusCode(201);
    }

    public function show(Material $material): MaterialResource
    {
        return new MaterialResource($material);
    }

    public function update(StoreMaterialRequest $request, Material $material): MaterialResource
    {
        $data = $request->validated();

        if (array_key_exists('slug', $data)) {
            $data['slug'] = $this->uniqueSlug($data['slug'] ?: $material->name, $material->id);
        }

        $material->update($data);

        return new MaterialResource($material->fresh());
    }

    public function destroy(Material $material): JsonResponse
    {
        $material->delete();

        return response()->json(['message' => 'Bahan dihapus.']);
    }

    private function uniqueSlug(string $value, ?int $ignoreId = null): string
    {
        $base = Str::slug($value) ?: 'bahan';
        $slug = $base;
        $i = 2;

        while (Material::query()->where('slug', $slug)->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}
