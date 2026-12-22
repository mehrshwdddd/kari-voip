<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class Insurance extends Model
{
    protected $fillable = [
        'name',
        'code',
        'coverage_percent',
        'max_coverage_amount',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'coverage_percent' => 'decimal:2',
            'max_coverage_amount' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }
}
