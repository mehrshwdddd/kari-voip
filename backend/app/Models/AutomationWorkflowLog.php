<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class AutomationWorkflowLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'workflow_id',
        'trigger_event',
        'trigger_payload',
        'executed_actions',
        'status',
        'error_message',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'trigger_payload' => 'array',
            'executed_actions' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function workflow(): BelongsTo
    {
        return $this->belongsTo(AutomationWorkflow::class, 'workflow_id');
    }
}
