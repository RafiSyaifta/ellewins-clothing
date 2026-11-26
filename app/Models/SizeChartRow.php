<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SizeChartRow extends Model
{
    /** @use HasFactory<\Database\Factories\SizeChartRowFactory> */
    use HasFactory;

    protected $fillable = [
        'size_chart_id',
        'size',
        'chest_width',
        'length',
        'recommendation',
        'extra',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'chest_width' => 'float',
            'length' => 'float',
            'extra' => 'array',
            'sort_order' => 'integer',
        ];
    }

    public function sizeChart(): BelongsTo
    {
        return $this->belongsTo(SizeChart::class);
    }
}
