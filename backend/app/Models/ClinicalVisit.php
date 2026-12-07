<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

final class ClinicalVisit extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'branch_id',
        'contact_id',
        'appointment_id',
        'doctor_id',
        'visit_type',
        'chief_complaint',
        'history',
        'examination',
        'diagnosis',
        'treatment_plan',
        'follow_up_instructions',
        'attachments',
        'version',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'attachments' => 'array',
            'version' => 'integer',
        ];
    }

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }

    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class);
    }
}
