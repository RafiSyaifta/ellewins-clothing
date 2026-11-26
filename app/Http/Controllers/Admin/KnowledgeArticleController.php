<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreKnowledgeArticleRequest;
use App\Http\Resources\KnowledgeArticleResource;
use App\Models\KnowledgeArticle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class KnowledgeArticleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = KnowledgeArticle::query()->orderBy('sort_order')->orderByDesc('id');

        if ($request->filled('type')) {
            $query->where('type', $request->input('type'));
        }

        return KnowledgeArticleResource::collection($query->get())->response();
    }

    public function store(StoreKnowledgeArticleRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['slug'] = $this->uniqueSlug($data['slug'] ?? $data['title']);
        $data['is_active'] ??= true;
        $data['sort_order'] ??= 0;

        $article = KnowledgeArticle::query()->create($data);

        return (new KnowledgeArticleResource($article))->response()->setStatusCode(201);
    }

    public function show(KnowledgeArticle $knowledgeArticle): KnowledgeArticleResource
    {
        return new KnowledgeArticleResource($knowledgeArticle);
    }

    public function update(StoreKnowledgeArticleRequest $request, KnowledgeArticle $knowledgeArticle): KnowledgeArticleResource
    {
        $data = $request->validated();

        if (array_key_exists('slug', $data)) {
            $data['slug'] = $this->uniqueSlug($data['slug'] ?: $knowledgeArticle->title, $knowledgeArticle->id);
        }

        $knowledgeArticle->update($data);

        return new KnowledgeArticleResource($knowledgeArticle->fresh());
    }

    public function destroy(KnowledgeArticle $knowledgeArticle): JsonResponse
    {
        $knowledgeArticle->delete();

        return response()->json(['message' => 'Artikel dihapus.']);
    }

    private function uniqueSlug(string $value, ?int $ignoreId = null): string
    {
        $base = Str::slug($value) ?: 'artikel';
        $slug = $base;
        $i = 2;

        while (KnowledgeArticle::query()->where('slug', $slug)->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}
