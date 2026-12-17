<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AutomationWorkflow;
use App\Models\AutomationWorkflowLog;
use App\Services\Workflows\WorkflowEngineService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class AutomationWorkflowController extends Controller
{
    public function __construct(
        private readonly WorkflowEngineService $engine
    ) {}

    private function authorizeAbility(Request $request, string $ability): void
    {
        abort_unless($request->user()?->can($ability), 403, 'شما مجوز دسترسی به گردش کار خودکار را ندارید.');
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorizeAbility($request, 'workflows.view');

        $workflows = AutomationWorkflow::with('creator:id,name')
            ->orderByDesc('is_active')
            ->latest()
            ->get();

        $recentLogs = AutomationWorkflowLog::with('workflow:id,name')
            ->latest('created_at')
            ->limit(25)
            ->get();

        return response()->json([
            'workflows' => $workflows,
            'logs' => $recentLogs,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorizeAbility($request, 'workflows.manage');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:300'],
            'trigger_event' => ['required', 'string', 'in:appointment.created,appointment.completed,appointment.no_show,invoice.created,invoice.paid,call.missed,call.ended,contact.created'],
            'conditions' => ['nullable', 'array'],
            'actions' => ['required', 'array', 'min:1'],
            'actions.*.type' => ['required', 'string', 'in:create_invoice,create_followup_appointment,send_sms,create_task,send_notification'],
            'actions.*.config' => ['nullable', 'array'],
            'is_active' => ['boolean'],
        ]);

        $workflow = AutomationWorkflow::create([
            ...$validated,
            'branch_id' => $request->user()->branch_id,
            'created_by' => $request->user()->id,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'message' => 'گردش کار خودکار با موفقیت ایجاد و فعال شد.',
            'workflow' => $workflow,
        ], 201);
    }

    public function update(Request $request, AutomationWorkflow $workflow): JsonResponse
    {
        $this->authorizeAbility($request, 'workflows.manage');

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:300'],
            'trigger_event' => ['sometimes', 'string', 'in:appointment.created,appointment.completed,appointment.no_show,invoice.created,invoice.paid,call.missed,call.ended,contact.created'],
            'conditions' => ['nullable', 'array'],
            'actions' => ['sometimes', 'array', 'min:1'],
            'is_active' => ['boolean'],
        ]);

        $workflow->update($validated);

        return response()->json([
            'message' => 'گردش کار به‌روزرسانی شد.',
            'workflow' => $workflow->fresh(),
        ]);
    }

    public function toggle(Request $request, AutomationWorkflow $workflow): JsonResponse
    {
        $this->authorizeAbility($request, 'workflows.manage');

        $workflow->update(['is_active' => ! $workflow->is_active]);

        return response()->json([
            'message' => $workflow->is_active ? 'گردش کار فعال شد.' : 'گردش کار موقتاً متوقف شد.',
            'workflow' => $workflow,
        ]);
    }

    public function test(Request $request, AutomationWorkflow $workflow): JsonResponse
    {
        $this->authorizeAbility($request, 'workflows.manage');

        $payload = $request->input('payload', [
            'customer_name' => 'مشتری تست گردش کار',
            'phone' => '09121112233',
            'amount' => 1200000,
            'invoice_number' => 'VR-TEST-100',
            'service_name' => 'مشاوره تخصصی',
        ]);

        $log = $this->engine->runWorkflow($workflow, is_array($payload) ? $payload : []);

        return response()->json([
            'message' => $log->status === 'success'
                ? 'گردش کار با موفقیت شبیه‌سازی و اجرا شد.'
                : 'اجرای گردش کار با وضعیت '.$log->status.' پایان یافت.',
            'log' => $log,
        ]);
    }

    public function destroy(Request $request, AutomationWorkflow $workflow): JsonResponse
    {
        $this->authorizeAbility($request, 'workflows.manage');

        $workflow->delete();

        return response()->json(['message' => 'گردش کار حذف شد.']);
    }
}
