<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class NotificationBroadcast extends Model
{
    protected $fillable = [
        'created_by',
        'title',
        'body',
        'category',
        'priority',
        'severity',
        'target_type',
        'target_values',
        'channels',
        'action_url',
        'recipients_count',
        'sent_at',
    ];

    protected function casts(): array
    {
        return [
            'target_values' => 'array',
            'channels' => 'array',
            'sent_at' => 'datetime',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
