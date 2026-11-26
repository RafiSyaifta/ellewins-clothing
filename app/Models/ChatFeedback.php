<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ChatFeedback extends Model
{
    /** @use HasFactory<\Database\Factories\ChatFeedbackFactory> */
    use HasFactory;

    public const RATING_UP = 'up';

    public const RATING_DOWN = 'down';

    protected $fillable = [
        'chat_session_id',
        'chat_message_id',
        'rating',
        'comment',
    ];

    public function session(): BelongsTo
    {
        return $this->belongsTo(ChatSession::class, 'chat_session_id');
    }

    public function message(): BelongsTo
    {
        return $this->belongsTo(ChatMessage::class, 'chat_message_id');
    }
}
