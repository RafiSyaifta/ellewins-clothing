<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SizeChartResource;
use App\Models\SizeChart;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SizeChartController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = SizeChart::query()->with('rows');

        if ($request->filled('category')) {
            $query->where(fn ($q) => $q->where('category_id', $request->input('category'))
                ->orWhereHas('category', fn ($c) => $c->where('slug', $request->input('category'))));
        }

        if ($request->filled('product')) {
            $query->where(fn ($q) => $q->where('product_id', $request->input('product'))
                ->orWhereHas('product', fn ($p) => $p->where('slug', $request->input('product'))));
        }

        return SizeChartResource::collection($query->orderBy('id')->get());
    }

    public function show(int $id): SizeChartResource
    {
        return new SizeChartResource(SizeChart::query()->with('rows')->findOrFail($id));
    }
}
