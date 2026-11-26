<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\KnowledgeArticleResource;
use App\Models\KnowledgeArticle;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class KnowledgeArticleController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = KnowledgeArticle::query()->active();

        if ($request->filled('type')) {
            $query->where('type', $request->input('type'));
        }

        if ($request->filled('search')) {
            $like = '%'.$request->input('search').'%';
            $query->where(fn ($q) => $q->where('title', 'like', $like)->orWhere('content', 'like', $like)->orWhere('summary', 'like', $like));
        }

        return KnowledgeArticleResource::collection(
            $query->orderBy('sort_order')->orderBy('id')->get()
        );
    }

    public function show(string $slug): KnowledgeArticleResource
    {
        return new KnowledgeArticleResource(
            KnowledgeArticle::query()->active()->where('slug', $slug)->firstOrFail()
        );
    }
}
