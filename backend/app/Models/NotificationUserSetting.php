<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

final class NotificationUserSetting extends Model
{
    protected $fillable = [
        'user_id',
        'quiet_hours_enabled',
        'quiet_hours_start',
        'quiet_hours_end',
        'allow_urgent_during_quiet',
    ];

    protected function casts(): array
    {
        return [
            'quiet_hours_enabled' => 'boolean',
            'allow_urgent_during_quiet' => 'boolean',
        ];
    }

    /**
     * Check if a given time (defaults to now in Asia/Tehran) falls inside the user's Quiet Hours.
     */
    public function isInQuietHours(?Carbon $now = null): bool
    {
        if (! $this->quiet_hours_enabled) {
            return false;
        }

        $current = ($now ?? now('Asia/Tehran'))->format('H:i');
        $start = $this->quiet_hours_start ?: '22:00';
        $end = $this->quiet_hours_end ?: '08:00';

        // Overnight window (e.g. 22:00 -> 08:00)
        if ($start > $end) {
            return $current >= $start || $current < $end;
        }

        return $current >= $start && $current < $end;
    }
}
