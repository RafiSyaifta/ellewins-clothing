<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreSizeChartRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:160'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'product_id' => ['nullable', 'integer', 'exists:products,id'],
            'unit' => ['nullable', 'string', 'max:20'],
            'rows' => ['nullable', 'array'],
            'rows.*.size' => ['required_with:rows', 'string', 'max:50'],
            'rows.*.chest_width' => ['nullable', 'numeric', 'min:0'],
            'rows.*.length' => ['nullable', 'numeric', 'min:0'],
            'rows.*.recommendation' => ['nullable', 'string', 'max:255'],
            'rows.*.sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
