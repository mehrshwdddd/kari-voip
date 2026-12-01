<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class WorkflowInstance extends Model
{
    public const STATUS_ACTIVE = 'active';

    public const STATUS_WAITING_TASK = 'waiting_task';

    public const STATUS_WAITING_DELAY = 'waiting_delay';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'workflow_id',
        'subject_type',
        'subject_id',
        'current_node_key',
        'status',
        'context_payload',
        'resume_at',
        'started_at',
        'completed_at',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'context_payload' => 'array',
            'resume_at' => 'datetime',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public function workflow(): BelongsTo
    {
        return $this->belongsTo(AutomationWorkflow::class, 'workflow_id');
    }
}
