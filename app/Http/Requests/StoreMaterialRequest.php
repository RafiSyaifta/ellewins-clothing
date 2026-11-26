<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMaterialRequest extends FormRequest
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
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120', Rule::unique('materials', 'slug')->ignore($this->route('material'))],
            'description' => ['nullable', 'string'],
            'care_instructions' => ['nullable', 'string'],
            'is_active' => ['boolean'],
        ];
    }
}
