<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class TreatmentPlanItem extends Model
{
    protected $fillable = [
        'treatment_plan_id',
        'service_id',
        'tooth_number',
        'procedure_name',
        'status',
        'price',
    ];

    public function plan(): BelongsTo
    {
        return $this->belongsTo(TreatmentPlan::class, 'treatment_plan_id');
    }
}
