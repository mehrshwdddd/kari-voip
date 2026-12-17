<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class NpsResponse extends Model
{
    protected $fillable = [
        'contact_id',
        'appointment_id',
        'token',
        'score',
        'comment',
        'status',
        'channel',
        'sent_at',
        'responded_at',
    ];

    protected function casts(): array
    {
        return [
            'score' => 'integer',
            'sent_at' => 'datetime',
            'responded_at' => 'datetime',
        ];
    }

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }

    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class);
    }
}
