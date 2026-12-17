<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\CustomStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

final class StatusBuilderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = CustomStatus::query()->orderBy('entity_type')->orderBy('sort_order')->orderBy('id');
        if ($request->filled('entity_type')) {
            $query->where('entity_type', $request->string('entity_type'));
        }

        $statuses = $query->get();

        return response()->json([
            'statuses' => $statuses,
            'grouped' => $statuses->groupBy('entity_type'),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('manage-module-settings');

        $validated = $request->validate([
            'entity_type' => ['required', 'string', 'in:appointment,invoice,task,lead'],
            'name' => ['required', 'string', 'max:100'],
            'slug' => [
                'nullable',
                'string',
                'max:64',
                Rule::unique('custom_statuses', 'slug')->where('entity_type', $request->input('entity_type')),
            ],
            'color' => ['nullable', 'string', 'max:24'],
            'icon' => ['nullable', 'string', 'max:48'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_default' => ['nullable', 'boolean'],
            'is_final' => ['nullable', 'boolean'],
            'locks_record' => ['nullable', 'boolean'],
            'converts_proforma' => ['nullable', 'boolean'],
            'cancels_scheduled_sms' => ['nullable', 'boolean'],
            'allowed_role_ids' => ['nullable', 'array'],
            'allowed_role_ids.*' => ['integer'],
        ]);

        if (! empty($validated['is_default'])) {
            CustomStatus::where('entity_type', $validated['entity_type'])->update(['is_default' => false]);
        }

        $slug = $validated['slug'] ?? ('st_'.Str::lower(Str::random(6)));

        $status = CustomStatus::create([
            ...$validated,
            'slug' => $slug,
            'color' => $validated['color'] ?? '#2563eb',
            'sort_order' => $validated['sort_order'] ?? (CustomStatus::where('entity_type', $validated['entity_type'])->count() + 1),
        ]);

        return response()->json([
            'message' => "وضعیت «{$status->name}» با موفقیت ایجاد شد.",
            'data' => $status,
        ], 201);
    }

    public function update(Request $request, CustomStatus $customStatus): JsonResponse
    {
        Gate::authorize('manage-module-settings');

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'color' => ['nullable', 'string', 'max:24'],
            'icon' => ['nullable', 'string', 'max:48'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_default' => ['nullable', 'boolean'],
            'is_final' => ['nullable', 'boolean'],
            'locks_record' => ['nullable', 'boolean'],
            'converts_proforma' => ['nullable', 'boolean'],
            'cancels_scheduled_sms' => ['nullable', 'boolean'],
            'allowed_role_ids' => ['nullable', 'array'],
            'allowed_role_ids.*' => ['integer'],
        ]);

        if (! empty($validated['is_default'])) {
            CustomStatus::where('entity_type', $customStatus->entity_type)
                ->where('id', '!=', $customStatus->id)
                ->update(['is_default' => false]);
        }

        $customStatus->update($validated);

        return response()->json([
            'message' => 'وضعیت به‌روزرسانی شد.',
            'data' => $customStatus->fresh(),
        ]);
    }

    public function reorder(Request $request): JsonResponse
    {
        Gate::authorize('manage-module-settings');

        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'exists:custom_statuses,id'],
        ]);

        foreach ($validated['ids'] as $pos => $id) {
            CustomStatus::where('id', $id)->update(['sort_order' => $pos + 1]);
        }

        return response()->json(['message' => 'ترتیب وضعیت‌ها ذخیره شد.']);
    }

    public function destroy(Request $request, CustomStatus $customStatus): JsonResponse
    {
        Gate::authorize('manage-module-settings');

        $customStatus->delete();

        return response()->json(['message' => 'وضعیت حذف شد.']);
    }
}
