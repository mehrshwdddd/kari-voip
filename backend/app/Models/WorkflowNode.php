<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class WorkflowNode extends Model
{
    public const TYPE_START = 'START';

    public const TYPE_CONDITION = 'CONDITION';

    public const TYPE_ACTION = 'ACTION';

    public const TYPE_WAIT_FOR_TASK = 'WAIT_FOR_TASK';

    public const TYPE_DELAY = 'DELAY';

    public const TYPE_VOIP_CALL = 'VOIP_CALL';

    public const TYPE_END = 'END';

    protected $fillable = [
        'workflow_id',
        'node_key',
        'type',
        'label',
        'position_x',
        'position_y',
        'config',
    ];

    protected function casts(): array
    {
        return [
            'position_x' => 'float',
            'position_y' => 'float',
            'config' => 'array',
        ];
    }

    public function workflow(): BelongsTo
    {
        return $this->belongsTo(AutomationWorkflow::class, 'workflow_id');
    }
}
