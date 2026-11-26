<?php

namespace App\Http\Requests;

use App\Models\ChatFeedback;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SubmitChatFeedbackRequest extends FormRequest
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
            'rating' => ['required', Rule::in([ChatFeedback::RATING_UP, ChatFeedback::RATING_DOWN])],
            'comment' => ['nullable', 'string', 'max:1000'],
            'chat_message_id' => ['nullable', 'integer', 'exists:chat_messages,id'],
        ];
    }
}
