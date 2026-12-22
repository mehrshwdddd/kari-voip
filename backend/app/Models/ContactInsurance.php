<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class ContactInsurance extends Model
{
    protected $fillable = [
        'contact_id',
        'insurance_id',
        'policy_number',
        'expires_at',
    ];

    protected function casts(): array
    {
        return ['expires_at' => 'date'];
    }

    public function insurance(): BelongsTo
    {
        return $this->belongsTo(Insurance::class);
    }

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }
}
