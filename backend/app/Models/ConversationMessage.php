<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class ConversationMessage extends Model
{
    protected $fillable = [
        'conversation_id',
        'sender_type',
        'user_id',
        'contact_id',
        'channel',
        'body',
        'status',
        'message_log_id',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'metadata' => 'array',
        ];
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }

    public function messageLog(): BelongsTo
    {
        return $this->belongsTo(MessageLog::class);
    }
}
