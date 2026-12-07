<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class ClinicalResource extends Model
{
    public const TYPE_EXAM_ROOM = 'exam_room';

    public const TYPE_CHAIR = 'chair';

    public const TYPE_DEVICE = 'device';

    public const TYPE_BED = 'bed';

    public const TYPE_OPERATING_ROOM = 'operating_room';

    protected $fillable = [
        'branch_id',
        'name',
        'resource_type',
        'department',
        'status',
        'capacity',
        'current_appointment_id',
        'notes',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'capacity' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }
}
