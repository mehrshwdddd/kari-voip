<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class BookingWaitlist extends Model
{
    protected $fillable = [
        'branch_id',
        'contact_id',
        'service_id',
        'staff_id',
        'preferred_date',
        'preferred_time_window',
        'status',
        'priority',
        'notes',
        'notified_at',
    ];

    protected function casts(): array
    {
        return [
            'preferred_date' => 'date',
            'priority' => 'integer',
            'notified_at' => 'datetime',
        ];
    }

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function staff(): BelongsTo
    {
        return $this->belongsTo(Staff::class);
    }
}
