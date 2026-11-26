<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class CatalogService
{
    /**
     * @return Collection<int, Category>
     */
    public function categories(): Collection
    {
        // Simpan sebagai array biasa: cache Laravel menolak unserialize objek model.
        $rows = Cache::remember('catalog:categories', 300, function (): array {
            return Category::query()
                ->active()
                ->withCount(['products' => fn (Builder $q) => $q->active()])
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get()
                ->map(fn (Category $category): array => $category->getAttributes())
                ->all();
        });

        return Category::hydrate(is_array($rows) ? $rows : []);
    }

    public function forgetCategoriesCache(): void
    {
        Cache::forget('catalog:categories');
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function products(array $filters = []): LengthAwarePaginator
    {
        $query = Product::query()
            ->active()
            ->with(['category', 'material', 'images', 'variants', 'activeVariants']);

        if (! empty($filters['category'])) {
            $category = $filters['category'];
            $query->whereHas('category', function (Builder $q) use ($category): void {
                $q->where('slug', $category)->orWhere('id', $category);
            });
        }

        if (! empty($filters['material'])) {
            $query->whereHas('material', fn (Builder $q) => $q->where('slug', $filters['material']));
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $query->where(function (Builder $q) use ($like): void {
                $q->where('name', 'like', $like)
                    ->orWhere('description', 'like', $like)
                    ->orWhereHas('category', fn (Builder $c) => $c->where('name', 'like', $like))
                    ->orWhereHas('material', fn (Builder $m) => $m->where('name', 'like', $like))
                    ->orWhereHas('activeVariants', fn (Builder $v) => $v->where('color_name', 'like', $like)->orWhere('size', 'like', $like));
            });
        }

        if (array_key_exists('in_stock', $filters) && $filters['in_stock'] !== null) {
            $query->whereHas('activeVariants', fn (Builder $q) => $q->where('stock', '>', 0));
        }

        if (! empty($filters['featured'])) {
            $query->where('is_featured', true);
        }

        match ($filters['sort'] ?? 'newest') {
            'price_asc' => $query->orderBy('price')->orderByDesc('id'),
            'price_desc' => $query->orderByDesc('price')->orderByDesc('id'),
            'name' => $query->orderBy('name'),
            'featured' => $query->orderByDesc('is_featured')->orderByDesc('id'),
            default => $query->orderByDesc('id'),
        };

        return $query->paginate(
            perPage: min(max((int) ($filters['per_page'] ?? 12), 1), 50),
            page: max((int) ($filters['page'] ?? 1), 1),
        );
    }

    public function findActiveBySlug(string $slug): Product
    {
        return Product::query()
            ->active()
            ->with(['category', 'material', 'images', 'variants', 'activeVariants', 'sizeCharts.rows', 'material'])
            ->where('slug', $slug)
            ->firstOrFail();
    }
}
