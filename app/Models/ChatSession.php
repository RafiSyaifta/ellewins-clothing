<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class ChatSession extends Model
{
    /** @use HasFactory<\Database\Factories\ChatSessionFactory> */
    use HasFactory;

    public const STATUS_AI = 'ai';

    public const STATUS_WAITING_ADMIN = 'waiting_admin';

    public const STATUS_ADMIN = 'admin';

    public const STATUS_CLOSED = 'closed';

    protected $fillable = [
        'uuid',
        'customer_name',
        'customer_contact',
        'channel',
        'status',
        'handoff_reason',
        'product_id',
        'context',
        'last_message_at',
    ];

    protected function casts(): array
    {
        return [
            'context' => 'array',
            'last_message_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (ChatSession $session): void {
            $session->uuid ??= (string) Str::uuid();
        });
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function messages(): HasMany
    {
        return $this->hasMany(ChatMessage::class)->orderBy('created_at')->orderBy('id');
    }

    public function feedback(): HasMany
    {
        return $this->hasMany(ChatFeedback::class);
    }
}
