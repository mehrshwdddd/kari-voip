<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class AutomationWorkflow extends Model
{
    protected $fillable = [
        'branch_id',
        'name',
        'description',
        'trigger_event',
        'conditions',
        'actions',
        'is_active',
        'executions_count',
        'last_executed_at',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'conditions' => 'array',
            'actions' => 'array',
            'is_active' => 'boolean',
            'last_executed_at' => 'datetime',
        ];
    }

    public function logs(): HasMany
    {
        return $this->hasMany(AutomationWorkflowLog::class, 'workflow_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
