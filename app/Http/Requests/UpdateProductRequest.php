<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProductRequest extends FormRequest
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
        $productId = $this->route('product');

        return [
            'category_id' => ['sometimes', 'integer', 'exists:categories,id'],
            'material_id' => ['nullable', 'integer', 'exists:materials,id'],
            'name' => ['sometimes', 'string', 'max:200'],
            'slug' => ['sometimes', 'nullable', 'string', 'max:200', Rule::unique('products', 'slug')->ignore($productId)->withoutTrashed()],
            'description' => ['nullable', 'string'],
            'care_instructions' => ['nullable', 'string'],
            'price' => ['sometimes', 'integer', 'min:0'],
            'status' => ['sometimes', Rule::in(['draft', 'active', 'archived'])],
            'is_featured' => ['boolean'],
        ];
    }
}
