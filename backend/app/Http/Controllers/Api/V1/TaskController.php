<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Task;
use App\Services\Notifications\NotificationService;
use App\Services\Workflows\StatefulWorkflowEngineService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class TaskController extends Controller
{
    public function __construct(
        private readonly NotificationService $notifications,
        private readonly StatefulWorkflowEngineService $statefulWorkflows
    ) {}

    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()?->can('tasks.view'), 403, 'شما مجوز مشاهده وظایف را ندارید.');

        $query = Task::with([
            'assignee:id,name,email',
            'creator:id,name',
            'contact:id,first_name,last_name,phone_primary',
            'branch:id,name',
        ]);

        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }
        if ($request->filled('priority')) {
            $query->where('priority', $request->string('priority'));
        }
        if ($request->filled('assigned_to')) {
            $query->where('assigned_to', $request->integer('assigned_to'));
        }
        if ($request->boolean('mine')) {
            $query->where('assigned_to', $request->user()->id);
        }
        if ($request->filled('search')) {
            $s = trim((string) $request->input('search'));
            $query->where(fn ($q) => $q->where('title', 'like', "%{$s}%")->orWhere('description', 'like', "%{$s}%"));
        }

        $tasks = $query->orderByRaw("CASE priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END")
            ->latest()
            ->paginate($request->integer('per_page', 30));

        return response()->json($tasks);
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()?->can('tasks.manage'), 403, 'شما مجوز ایجاد وظیفه را ندارید.');

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:2000'],
            'status' => ['nullable', 'string', 'in:todo,in_progress,review,done,cancelled'],
            'priority' => ['nullable', 'string', 'in:low,medium,high,urgent'],
            'due_at' => ['nullable', 'date'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'contact_id' => ['nullable', 'exists:contacts,id'],
            'call_id' => ['nullable', 'exists:calls,id'],
            'appointment_id' => ['nullable', 'exists:appointments,id'],
            'invoice_id' => ['nullable', 'exists:invoices,id'],
            'checklist' => ['nullable', 'array'],
        ]);

        $task = Task::create([
            ...$validated,
            'status' => $validated['status'] ?? 'todo',
            'priority' => $validated['priority'] ?? 'medium',
            'branch_id' => $request->user()->branch_id,
            'created_by' => $request->user()->id,
            'assigned_to' => $validated['assigned_to'] ?? $request->user()->id,
        ]);

        if ($task->assigned_to && $task->assigned_to !== $request->user()->id) {
            $this->notifications->sendToUser(
                $task->assigned_to,
                'task',
                "وظیفه جدید برای شما: {$task->title}",
                "توسط {$request->user()->name} به شما ارجاع داده شد.",
                '/tasks',
                ['task_id' => $task->id]
            );
        }

        return response()->json([
            'message' => 'وظیفه با موفقیت ثبت شد.',
            'data' => $task->load(['assignee:id,name', 'contact:id,first_name,last_name,phone_primary']),
        ], 201);
    }

    public function update(Request $request, Task $task): JsonResponse
    {
        abort_unless($request->user()?->can('tasks.manage'), 403, 'شما مجوز ویرایش وظیفه را ندارید.');

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:200'],
            'task_type' => ['sometimes', 'string', 'in:general,follow_up,system_workflow'],
            'description' => ['nullable', 'string', 'max:2000'],
            'outcome_notes' => ['nullable', 'string', 'max:2000'],
            'status' => ['sometimes', 'string', 'in:todo,in_progress,review,done,cancelled'],
            'priority' => ['sometimes', 'string', 'in:low,medium,high,urgent'],
            'due_at' => ['nullable', 'date'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'checklist' => ['nullable', 'array'],
        ]);

        $wasDone = $task->status === 'done';
        if (isset($validated['status']) && $validated['status'] === 'done' && ! $task->completed_at) {
            $validated['completed_at'] = now();
        }

        $task->update($validated);

        if (! $wasDone && $task->status === 'done') {
            $this->statefulWorkflows->onTaskCompleted($task->fresh());
        }

        return response()->json([
            'message' => 'وظیفه به‌روزرسانی شد.',
            'data' => $task->fresh(['assignee:id,name', 'contact:id,first_name,last_name,phone_primary']),
        ]);
    }

    public function destroy(Request $request, Task $task): JsonResponse
    {
        abort_unless($request->user()?->can('tasks.manage'), 403, 'شما مجوز حذف وظیفه را ندارید.');

        $task->delete();

        return response()->json(['message' => 'وظیفه حذف شد.']);
    }
}
