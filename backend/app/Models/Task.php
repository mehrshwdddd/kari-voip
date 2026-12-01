<?php

namespace App\Models;

use App\Traits\HasOwnershipScope;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class Task extends Model
{
    use HasOwnershipScope;

    protected $fillable = [
        'branch_id',
        'title',
        'task_type',
        'description',
        'outcome_notes',
        'status',
        'priority',
        'due_at',
        'assigned_to',
        'created_by',
        'contact_id',
        'call_id',
        'appointment_id',
        'invoice_id',
        'workflow_instance_id',
        'workflow_node_key',
        'auto_advance',
        'checklist',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'due_at' => 'datetime',
            'completed_at' => 'datetime',
            'checklist' => 'array',
        ];
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class);
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class);
    }
}
