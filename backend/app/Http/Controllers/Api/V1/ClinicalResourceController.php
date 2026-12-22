<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\ClinicalResource;
use App\Support\DataScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ClinicalResourceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = ClinicalResource::with('branch:id,name')->orderBy('resource_type')->orderBy('name');
        DataScope::constrainQuery($query, $request->user(), 'appointments', 'branch_id');
        if ($request->filled('resource_type')) {
            $query->where('resource_type', $request->string('resource_type'));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        $resources = $query->get();

        $summary = [
            'total' => $resources->count(),
            'available' => $resources->where('status', 'available')->count(),
            'occupied' => $resources->where('status', 'occupied')->count(),
            'cleaning' => $resources->where('status', 'cleaning')->count(),
            'maintenance' => $resources->where('status', 'maintenance')->count(),
            'beds_available' => $resources->where('resource_type', 'bed')->where('status', 'available')->count(),
            'beds_total' => $resources->where('resource_type', 'bed')->count(),
            'or_available' => $resources->where('resource_type', 'operating_room')->where('status', 'available')->count(),
            'or_total' => $resources->where('resource_type', 'operating_room')->count(),
        ];

        return response()->json([
            'data' => $resources,
            'summary' => $summary,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()?->can('resources.manage'), 403, 'شما مجوز مدیریت منابع درمانی را ندارید.');

        $validated = $request->validate([
            'branch_id' => ['nullable', 'exists:branches,id'],
            'name' => ['required', 'string', 'max:120'],
            'resource_type' => ['required', 'string', 'in:exam_room,chair,device,bed,operating_room'],
            'department' => ['nullable', 'string', 'max:80'],
            'status' => ['nullable', 'string', 'in:available,occupied,cleaning,maintenance'],
            'capacity' => ['nullable', 'integer', 'min:1', 'max:50'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $resource = ClinicalResource::create([
            ...$validated,
            'branch_id' => DataScope::enforceBranchInput($request->user(), $validated['branch_id'] ?? $request->user()->branch_id, 'appointments'),
            'status' => $validated['status'] ?? 'available',
            'capacity' => $validated['capacity'] ?? 1,
        ]);

        return response()->json([
            'message' => "منبع درمانی «{$resource->name}» با موفقیت ثبت شد.",
            'data' => $resource,
        ], 201);
    }

    public function updateStatus(Request $request, ClinicalResource $clinicalResource): JsonResponse
    {
        abort_unless(
            $request->user()?->can('resources.manage') || $request->user()?->can('reception.queue.manage'),
            403,
            'شما مجوز تغییر وضعیت منابع درمانی را ندارید.'
        );

        DataScope::requireBranch($request->user(), $clinicalResource->branch_id, 'appointments');

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:available,occupied,cleaning,maintenance'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $clinicalResource->update([
            'status' => $validated['status'],
            'notes' => $validated['notes'] ?? $clinicalResource->notes,
            'current_appointment_id' => $validated['status'] === 'available' ? null : $clinicalResource->current_appointment_id,
        ]);

        return response()->json([
            'message' => 'وضعیت منبع درمانی به‌روزرسانی شد.',
            'data' => $clinicalResource->fresh(),
        ]);
    }

    public function destroy(Request $request, ClinicalResource $clinicalResource): JsonResponse
    {
        abort_unless($request->user()?->can('resources.manage'), 403, 'شما مجوز حذف منابع درمانی را ندارید.');
        DataScope::requireBranch($request->user(), $clinicalResource->branch_id, 'appointments');

        $clinicalResource->delete();

        return response()->json(['message' => 'منبع درمانی حذف شد.']);
    }
}
