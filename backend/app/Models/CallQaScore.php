<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class CallQaScore extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'call_id',
        'scored_by',
        'engine',
        'score',
        'criteria',
        'summary',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'criteria' => 'array',
            'score' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    public function call(): BelongsTo
    {
        return $this->belongsTo(Call::class);
    }
}
