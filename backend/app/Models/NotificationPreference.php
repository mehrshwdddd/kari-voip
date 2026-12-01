<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class NotificationPreference extends Model
{
    protected $fillable = [
        'user_id',
        'category',
        'channel_in_app',
        'channel_sound',
        'channel_sms',
        'channel_email',
    ];

    protected function casts(): array
    {
        return [
            'channel_in_app' => 'boolean',
            'channel_sound' => 'boolean',
            'channel_sms' => 'boolean',
            'channel_email' => 'boolean',
        ];
    }
}
