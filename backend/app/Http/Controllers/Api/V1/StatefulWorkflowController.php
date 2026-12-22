<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AutomationWorkflow;
use App\Models\WorkflowEdge;
use App\Models\WorkflowInstance;
use App\Models\WorkflowNode;
use App\Services\Workflows\StatefulWorkflowEngineService;
use App\Support\DataScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class StatefulWorkflowController extends Controller
{
    public function __construct(
        private readonly StatefulWorkflowEngineService $engine
    ) {}

    private function authorizeAbility(Request $request, string $ability): void
    {
        abort_unless($request->user()?->can($ability), 403, 'شما مجوز دسترسی به گردش کار را ندارید.');
    }

    public function getGraph(Request $request, AutomationWorkflow $workflow): JsonResponse
    {
        $this->authorizeAbility($request, 'workflows.view');
        DataScope::requireBranch($request->user(), $workflow->branch_id, 'workflows');

        return response()->json([
            'workflow' => $workflow,
            'nodes' => WorkflowNode::where('workflow_id', $workflow->id)->get(),
            'edges' => WorkflowEdge::where('workflow_id', $workflow->id)->get(),
        ]);
    }

    public function saveGraph(Request $request, AutomationWorkflow $workflow): JsonResponse
    {
        $this->authorizeAbility($request, 'workflows.manage');
        DataScope::requireBranch($request->user(), $workflow->branch_id, 'workflows');

        $validated = $request->validate([
            'nodes' => ['required', 'array', 'min:1'],
            'nodes.*.node_key' => ['required', 'string', 'max:64'],
            'nodes.*.type' => ['required', 'string', 'in:START,CONDITION,ACTION,WAIT_FOR_TASK,DELAY,VOIP_CALL,END'],
            'nodes.*.label' => ['required', 'string', 'max:160'],
            'nodes.*.position_x' => ['nullable', 'numeric'],
            'nodes.*.position_y' => ['nullable', 'numeric'],
            'nodes.*.config' => ['nullable', 'array'],
            'edges' => ['nullable', 'array'],
            'edges.*.source_node_key' => ['required', 'string', 'max:64'],
            'edges.*.target_node_key' => ['required', 'string', 'max:64'],
            'edges.*.label' => ['nullable', 'string', 'max:80'],
            'edges.*.condition' => ['nullable', 'string', 'max:120'],
        ]);

        DB::transaction(function () use ($workflow, $validated): void {
            WorkflowNode::where('workflow_id', $workflow->id)->delete();
            WorkflowEdge::where('workflow_id', $workflow->id)->delete();

            foreach ($validated['nodes'] as $n) {
                WorkflowNode::create([
                    'workflow_id' => $workflow->id,
                    'node_key' => $n['node_key'],
                    'type' => $n['type'],
                    'label' => $n['label'],
                    'position_x' => $n['position_x'] ?? 0,
                    'position_y' => $n['position_y'] ?? 0,
                    'config' => $n['config'] ?? [],
                ]);
            }

            foreach ($validated['edges'] ?? [] as $e) {
                WorkflowEdge::create([
                    'workflow_id' => $workflow->id,
                    'source_node_key' => $e['source_node_key'],
                    'target_node_key' => $e['target_node_key'],
                    'label' => $e['label'] ?? null,
                    'condition' => $e['condition'] ?? null,
                ]);
            }
        });

        return response()->json(['message' => 'گراف بصری گردش کار با موفقیت ذخیره شد.']);
    }

    public function instances(Request $request): JsonResponse
    {
        $this->authorizeAbility($request, 'workflows.view');

        $query = WorkflowInstance::with('workflow:id,name,trigger_event')->latest();
        $user = $request->user();
        if (! DataScope::hasExplicitAllScope($user, 'workflows')) {
            $query->whereHas('workflow', function ($q) use ($user): void {
                $user->branch_id === null ? $q->whereNull('branch_id') : $q->where('branch_id', $user->branch_id);
            });
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        return response()->json(['data' => $query->limit(50)->get()]);
    }

    public function startInstance(Request $request, AutomationWorkflow $workflow): JsonResponse
    {
        abort_unless(
            $request->user()?->can('workflows.manage') || $request->user()?->can('workflows.instances.control'),
            403,
            'شما مجوز آغاز گردش کار را ندارید.'
        );

        DataScope::requireBranch($request->user(), $workflow->branch_id, 'workflows');

        $validated = $request->validate([
            'subject_type' => ['required', 'string', 'in:appointment,invoice,contact,call,task'],
            'subject_id' => ['required', 'integer', 'min:1'],
            'context' => ['nullable', 'array'],
        ]);

        $instance = $this->engine->startInstance(
            $workflow,
            $validated['subject_type'],
            (int) $validated['subject_id'],
            $validated['context'] ?? []
        );

        if (! $instance) {
            return response()->json(['message' => 'این گردش کار گره شروع (START) ندارد.'], 422);
        }

        return response()->json([
            'message' => 'پرونده گردش کار با موفقیت آغاز شد.',
            'data' => $instance,
        ], 201);
    }

    public function advanceInstance(Request $request, WorkflowInstance $instance): JsonResponse
    {
        $this->authorizeAbility($request, 'workflows.instances.control');
        $workflowBranch = $instance->workflow?->getAttribute('branch_id');
        DataScope::requireBranch($request->user(), is_numeric($workflowBranch) ? (int) $workflowBranch : null, 'workflows');

        $updated = $this->engine->advance($instance, $request->input('context', []));

        return response()->json([
            'message' => 'پرونده به مرحله بعدی هدایت شد.',
            'data' => $updated,
        ]);
    }

    public function goBackInstance(Request $request, WorkflowInstance $instance): JsonResponse
    {
        $this->authorizeAbility($request, 'workflows.instances.control');
        $workflowBranch = $instance->workflow?->getAttribute('branch_id');
        DataScope::requireBranch($request->user(), is_numeric($workflowBranch) ? (int) $workflowBranch : null, 'workflows');

        $updated = $this->engine->goBack($instance);

        return response()->json([
            'message' => 'پرونده به مرحله قبلی بازگردانده شد و تسک‌های باز لغو شدند.',
            'data' => $updated,
        ]);
    }
}
