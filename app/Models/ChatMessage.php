<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ChatMessage extends Model
{
    /** @use HasFactory<\Database\Factories\ChatMessageFactory> */
    use HasFactory;

    public const ROLE_USER = 'user';

    public const ROLE_ASSISTANT = 'assistant';

    public const ROLE_ADMIN = 'admin';

    public const ROLE_SYSTEM = 'system';

    public const STATUS_OK = 'ok';

    public const STATUS_FALLBACK = 'fallback';

    public const STATUS_ERROR = 'error';

    protected $fillable = [
        'chat_session_id',
        'role',
        'content',
        'category',
        'metadata',
        'response_time_ms',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'metadata' => 'array',
            'response_time_ms' => 'integer',
        ];
    }

    public function session(): BelongsTo
    {
        return $this->belongsTo(ChatSession::class, 'chat_session_id');
    }

    public function feedback(): HasOne
    {
        return $this->hasOne(ChatFeedback::class);
    }
}
