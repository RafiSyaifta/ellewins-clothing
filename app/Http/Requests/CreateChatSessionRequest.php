<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CreateChatSessionRequest extends FormRequest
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
            'customer_name' => ['nullable', 'string', 'max:120'],
            'customer_contact' => ['nullable', 'string', 'max:120'],
            'channel' => ['nullable', 'string', 'max:40'],
            'product_id' => ['nullable', 'integer', 'exists:products,id'],
            'context' => ['nullable', 'array'],
        ];
    }
}
