<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class LoyaltyTransaction extends Model
{
    protected $fillable = [
        'contact_id',
        'points',
        'type',
        'reason',
        'reference_type',
        'reference_id',
        'created_by',
    ];

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }
}
