<?php

namespace App\Services\Workflows;

use App\Models\Appointment;
use App\Models\AutomationWorkflow;
use App\Models\Invoice;
use App\Models\Task;
use App\Models\User;
use App\Models\WorkflowEdge;
use App\Models\WorkflowInstance;
use App\Models\WorkflowNode;
use App\Services\Notifications\NotificationService;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

/**
 * Stateful Graph-Based BPMS Workflow Engine (inspired by crm-laravel).
 * Supports START, CONDITION (بله/خیر & numeric/equality expressions),
 * ACTION, WAIT_FOR_TASK (pauses until Task done -> auto_advance), DELAY, END,
 * and GoBack (reverts to previous node & auto-cancels open tasks on current node).
 */
final class StatefulWorkflowEngineService
{
    public function __construct(
        private readonly NotificationService $notifications
    ) {}

    public function startInstance(
        AutomationWorkflow $workflow,
        string $subjectType,
        int $subjectId,
        array $context = []
    ): ?WorkflowInstance {
        $startNode = WorkflowNode::where('workflow_id', $workflow->id)
            ->where('type', WorkflowNode::TYPE_START)
            ->first();

        if (! $startNode) {
            return null;
        }

        $instance = DB::transaction(function () use ($workflow, $startNode, $subjectType, $subjectId, $context): WorkflowInstance {
            $inst = WorkflowInstance::create([
                'workflow_id' => $workflow->id,
                'subject_type' => $subjectType,
                'subject_id' => $subjectId,
                'current_node_key' => $startNode->node_key,
                'status' => WorkflowInstance::STATUS_ACTIVE,
                'context_payload' => $context,
                'started_at' => now(),
                'created_by' => Auth::id(),
            ]);

            $this->logTransition($inst->id, null, $startNode->node_key, 'START');

            return $inst;
        });

        $this->advance($instance, $context);

        return $instance->fresh();
    }

    public function advance(WorkflowInstance $instance, array $overrideContext = [], int $depth = 0): WorkflowInstance
    {
        if ($depth > 20 || in_array($instance->status, [WorkflowInstance::STATUS_COMPLETED, WorkflowInstance::STATUS_CANCELLED], true)) {
            return $instance;
        }

        $context = array_merge($instance->context_payload ?? [], $overrideContext);
        if (! empty($overrideContext)) {
            $instance->update(['context_payload' => $context]);
        }

        $currentNode = WorkflowNode::where('workflow_id', $instance->workflow_id)
            ->where('node_key', $instance->current_node_key)
            ->first();

        if (! $currentNode) {
            return $instance;
        }

        $edges = WorkflowEdge::where('workflow_id', $instance->workflow_id)
            ->where('source_node_key', $currentNode->node_key)
            ->get();

        if ($edges->isEmpty()) {
            if ($currentNode->type === WorkflowNode::TYPE_END) {
                $this->complete($instance);
            }

            return $instance->fresh();
        }

        $matchedEdge = $this->selectEdge($currentNode, $edges->all(), $context);
        if (! $matchedEdge) {
            return $instance->fresh();
        }

        $targetNode = WorkflowNode::where('workflow_id', $instance->workflow_id)
            ->where('node_key', $matchedEdge->target_node_key)
            ->first();

        if (! $targetNode) {
            return $instance->fresh();
        }

        $this->logTransition($instance->id, $currentNode->node_key, $targetNode->node_key, 'ADVANCE');
        $instance->update([
            'current_node_key' => $targetNode->node_key,
            'status' => WorkflowInstance::STATUS_ACTIVE,
            'resume_at' => null,
        ]);

        // Execute target node behavior
        if ($targetNode->type === WorkflowNode::TYPE_END) {
            $this->complete($instance);

            return $instance->fresh();
        }

        if ($targetNode->type === WorkflowNode::TYPE_WAIT_FOR_TASK) {
            $this->createTaskAndPause($instance, $targetNode, $context);

            return $instance->fresh();
        }

        if ($targetNode->type === WorkflowNode::TYPE_DELAY) {
            $delayMinutes = max(1, (int) ($targetNode->config['delay_minutes'] ?? 60));
            $instance->update([
                'status' => WorkflowInstance::STATUS_WAITING_DELAY,
                'resume_at' => now()->addMinutes($delayMinutes),
            ]);

            return $instance->fresh();
        }

        if ($targetNode->type === WorkflowNode::TYPE_ACTION) {
            $this->executeActionNode($instance, $targetNode, $context);
        }

        // Auto-advance through START, CONDITION, ACTION
        return $this->advance($instance->fresh(), [], $depth + 1);
    }

    /**
     * Revert instance to its previous node and auto-cancel any open tasks spawned at current node.
     */
    public function goBack(WorkflowInstance $instance): WorkflowInstance
    {
        $lastAdvance = DB::table('workflow_instance_transitions')
            ->where('instance_id', $instance->id)
            ->where('to_node_key', $instance->current_node_key)
            ->where('transition_type', 'ADVANCE')
            ->orderByDesc('id')
            ->first();

        if (! $lastAdvance || ! $lastAdvance->from_node_key) {
            return $instance;
        }

        DB::transaction(function () use ($instance, $lastAdvance): void {
            Task::where('workflow_instance_id', $instance->id)
                ->where('workflow_node_key', $instance->current_node_key)
                ->whereIn('status', ['todo', 'in_progress', 'review'])
                ->update([
                    'status' => 'cancelled',
                    'completed_at' => now(),
                ]);

            $this->logTransition($instance->id, $instance->current_node_key, $lastAdvance->from_node_key, 'BACK');

            $instance->update([
                'current_node_key' => $lastAdvance->from_node_key,
                'status' => WorkflowInstance::STATUS_ACTIVE,
                'completed_at' => null,
            ]);
        });

        return $instance->fresh();
    }

    /**
     * Resume workflow instances paused on a DELAY node whose resume time has arrived.
     */
    public function resumeDueDelays(): int
    {
        $due = WorkflowInstance::where('status', WorkflowInstance::STATUS_WAITING_DELAY)
            ->whereNotNull('resume_at')
            ->where('resume_at', '<=', now())
            ->orderBy('resume_at')
            ->limit(50)
            ->get();

        $resumed = 0;

        foreach ($due as $instance) {
            try {
                $this->advance($instance);
                $resumed++;
            } catch (\Throwable $e) {
                report($e);
            }
        }

        return $resumed;
    }

    /**
     * Called automatically when a workflow-linked Task transitions to `done`.
     */
    public function onTaskCompleted(Task $task): void
    {
        if (! $task->workflow_instance_id || ! $task->auto_advance) {
            return;
        }

        $pendingSiblingTasks = Task::where('workflow_instance_id', $task->workflow_instance_id)
            ->where('workflow_node_key', $task->workflow_node_key)
            ->whereNotIn('status', ['done', 'cancelled'])
            ->count();

        if ($pendingSiblingTasks > 0) {
            return;
        }

        $instance = WorkflowInstance::find($task->workflow_instance_id);
        if ($instance && $instance->status === WorkflowInstance::STATUS_WAITING_TASK) {
            $this->advance($instance, ['last_task_outcome' => $task->outcome_notes]);
        }
    }

    private function createTaskAndPause(WorkflowInstance $instance, WorkflowNode $node, array $context): void
    {
        $cfg = $node->config ?? [];
        $assigneeId = $this->resolveAssignee($cfg, $context);
        $title = $this->renderTokens((string) ($cfg['title'] ?? $node->label), $context);
        $description = $this->renderTokens((string) ($cfg['description'] ?? ''), $context);

        $appointmentId = $instance->subject_type === 'appointment' ? $instance->subject_id : ($context['appointment_id'] ?? null);
        if ($appointmentId && ! Appointment::whereKey($appointmentId)->exists()) {
            $appointmentId = null;
        }
        $invoiceId = $instance->subject_type === 'invoice' ? $instance->subject_id : ($context['invoice_id'] ?? null);
        if ($invoiceId && ! Invoice::whereKey($invoiceId)->exists()) {
            $invoiceId = null;
        }

        Task::create([
            'title' => $title,
            'task_type' => 'system_workflow',
            'description' => $description ?: null,
            'status' => 'todo',
            'priority' => $cfg['priority'] ?? 'high',
            'due_at' => now()->addHours((int) ($cfg['due_hours'] ?? 24)),
            'assigned_to' => $assigneeId,
            'created_by' => $instance->created_by ?? Auth::id(),
            'contact_id' => $context['contact_id'] ?? null,
            'appointment_id' => $appointmentId,
            'invoice_id' => $invoiceId,
            'workflow_instance_id' => $instance->id,
            'workflow_node_key' => $node->node_key,
            'auto_advance' => (bool) ($cfg['auto_advance'] ?? true),
        ]);

        $instance->update(['status' => WorkflowInstance::STATUS_WAITING_TASK]);
    }

    private function executeActionNode(WorkflowInstance $instance, WorkflowNode $node, array $context): void
    {
        $cfg = $node->config ?? [];
        $actionType = $cfg['action_type'] ?? 'send_notification';

        if ($actionType === 'send_notification') {
            $title = $this->renderTokens((string) ($cfg['title'] ?? $node->label), $context);
            $body = $this->renderTokens((string) ($cfg['body'] ?? 'مرحله گردش کار اجرا شد.'), $context);
            $targetUserId = $this->resolveAssignee($cfg, $context);

            if ($targetUserId) {
                $this->notifications->sendToUser($targetUserId, 'workflow', $title, $body, '/workflows', [
                    'workflow_instance_id' => $instance->id,
                ]);
            }
        }
    }

    /**
     * @param  list<WorkflowEdge>  $edges
     */
    private function selectEdge(WorkflowNode $node, array $edges, array $context): ?WorkflowEdge
    {
        if ($node->type === WorkflowNode::TYPE_CONDITION) {
            $expr = (string) ($node->config['condition_expression'] ?? '');
            $result = $this->evaluateExpression($expr, $context);

            foreach ($edges as $edge) {
                $cond = mb_strtolower(trim((string) $edge->condition));
                $isYes = in_array($cond, ['بله', 'yes', 'true', '1'], true);
                $isNo = in_array($cond, ['خیر', 'no', 'false', '0'], true);

                if (($result && $isYes) || (! $result && $isNo)) {
                    return $edge;
                }
            }

            return null;
        }

        foreach ($edges as $edge) {
            if (empty($edge->condition) || $this->evaluateExpression((string) $edge->condition, $context)) {
                return $edge;
            }
        }

        return $edges[0] ?? null;
    }

    private function evaluateExpression(string $expr, array $context): bool
    {
        $expr = trim($expr);
        if ($expr === '') {
            return true;
        }

        foreach (['>=', '<=', '!=', '=', '>', '<'] as $op) {
            if (str_contains($expr, $op)) {
                [$field, $expected] = array_map('trim', explode($op, $expr, 2));
                $actual = data_get($context, $field);

                return match ($op) {
                    '>=' => (float) $actual >= (float) $expected,
                    '<=' => (float) $actual <= (float) $expected,
                    '>' => (float) $actual > (float) $expected,
                    '<' => (float) $actual < (float) $expected,
                    '!=' => (string) $actual !== $expected,
                    default => (string) $actual === $expected,
                };
            }
        }

        return (bool) data_get($context, $expr);
    }

    private function resolveAssignee(array $cfg, array $context): ?int
    {
        $target = $cfg['assignee_target'] ?? 'context_owner';
        if ($target === 'specific_user' && ! empty($cfg['assignee_user_id'])) {
            return (int) $cfg['assignee_user_id'];
        }
        if (! empty($context['assigned_user_id'])) {
            return (int) $context['assigned_user_id'];
        }

        return Auth::id() ?? User::query()->value('id');
    }

    private function renderTokens(string $text, array $context): string
    {
        return preg_replace_callback('/\{([a-zA-Z0-9_.]+)\}/', function (array $m) use ($context): string {
            $val = data_get($context, $m[1]);

            return $val !== null ? (string) $val : $m[0];
        }, $text) ?? $text;
    }

    private function complete(WorkflowInstance $instance): void
    {
        $this->logTransition($instance->id, $instance->current_node_key, null, 'COMPLETE');
        $instance->update([
            'status' => WorkflowInstance::STATUS_COMPLETED,
            'completed_at' => now(),
        ]);
    }

    private function logTransition(int $instanceId, ?string $from, ?string $to, string $type, array $meta = []): void
    {
        DB::table('workflow_instance_transitions')->insert([
            'instance_id' => $instanceId,
            'from_node_key' => $from,
            'to_node_key' => $to,
            'transition_type' => $type,
            'actor_id' => Auth::id(),
            'meta' => ! empty($meta) ? json_encode($meta, JSON_UNESCAPED_UNICODE) : null,
            'created_at' => now(),
        ]);
    }
}
