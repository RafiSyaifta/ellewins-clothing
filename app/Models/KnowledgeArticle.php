<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class KnowledgeArticle extends Model
{
    /** @use HasFactory<\Database\Factories\KnowledgeArticleFactory> */
    use HasFactory;

    public const TYPE_FAQ = 'faq';

    public const TYPE_POLICY = 'policy';

    public const TYPE_STYLE_GUIDE = 'style_guide';

    public const TYPE_STORE_INFO = 'store_info';

    protected $fillable = [
        'title',
        'slug',
        'type',
        'category',
        'summary',
        'content',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }
}
