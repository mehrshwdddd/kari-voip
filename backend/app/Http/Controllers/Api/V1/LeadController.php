<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Lead;
use App\Models\LeadStage;
use App\Services\CRM\LeadPipelineService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class LeadController extends Controller
{
    public function __construct(
        private readonly LeadPipelineService $pipeline
    ) {}

    public function stages(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Lead::class);

        $stages = $this->pipeline->ensureDefaultStages();

        return response()->json(['data' => $stages]);
    }

    public function pipeline(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Lead::class);

        $user = $request->user();
        $stages = $this->pipeline->ensureDefaultStages();

        $query = Lead::with(['stage', 'assignedUser:id,name', 'convertedContact:id,first_name,last_name,phone_primary'])
            ->visibleTo($user, 'leads', 'assigned_user_id', 'created_by', 'branch_id');

        if ($request->filled('assigned_user_id')) {
            $query->where('assigned_user_id', $request->integer('assigned_user_id'));
        }
        if ($request->boolean('mine')) {
            $query->where('assigned_user_id', $user->id);
        }
        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search): void {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('contact_name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $leads = $query->orderByDesc('last_activity_at')->orderByDesc('id')->get();

        $grouped = $leads->groupBy('stage_id');
        $stageData = collect($stages)->map(function (LeadStage $stage) use ($grouped): array {
            $stageLeads = $grouped->get($stage->id, collect())->values();

            return [
                'id' => $stage->id,
                'name' => $stage->name,
                'slug' => $stage->slug,
                'color' => $stage->color,
                'sort_order' => $stage->sort_order,
                'is_won' => $stage->is_won,
                'is_lost' => $stage->is_lost,
                'leads_count' => $stageLeads->count(),
                'leads_value' => round((float) $stageLeads->sum(fn (Lead $lead) => (float) $lead->value_amount), 2),
                'leads' => $stageLeads,
            ];
        })->values();

        $total = $leads->count();
        $won = $leads->where('status', 'won')->count();
        $open = $leads->where('status', 'open')->count();

        return response()->json([
            'stages' => $stageData,
            'stats' => [
                'total' => $total,
                'open' => $open,
                'won' => $won,
                'lost' => $leads->where('status', 'lost')->count(),
                'conversion_rate' => $total > 0 ? round(($won / $total) * 100, 1) : 0,
                'open_value' => round((float) $leads->where('status', 'open')->sum(fn (Lead $lead) => (float) $lead->value_amount), 2),
                'won_value' => round((float) $leads->where('status', 'won')->sum(fn (Lead $lead) => (float) $lead->value_amount), 2),
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Lead::class);

        $user = $request->user();
        $query = Lead::with(['stage', 'assignedUser:id,name', 'creator:id,name', 'convertedContact:id,first_name,last_name,phone_primary'])
            ->visibleTo($user, 'leads', 'assigned_user_id', 'created_by', 'branch_id');

        if ($request->filled('stage_id')) {
            $query->where('stage_id', $request->integer('stage_id'));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }
        if ($request->filled('source')) {
            $query->where('source', $request->string('source'));
        }
        if ($request->filled('assigned_user_id')) {
            $query->where('assigned_user_id', $request->integer('assigned_user_id'));
        }
        if ($request->boolean('mine')) {
            $query->where('assigned_user_id', $user->id);
        }
        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search): void {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('contact_name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $leads = $query->orderByDesc('last_activity_at')->orderByDesc('id')
            ->paginate($request->integer('per_page', 25));

        return response()->json($leads);
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorize('create', Lead::class);

        $validated = $request->validate($this->rules());

        $lead = $this->pipeline->createLead([
            ...$validated,
            'branch_id' => $validated['branch_id'] ?? $request->user()->branch_id,
        ], $request->user());

        return response()->json([
            'message' => 'سرنخ جدید در قیف فروش ثبت شد.',
            'data' => $lead,
        ], 201);
    }

    public function show(Request $request, Lead $lead): JsonResponse
    {
        $this->authorize('view', $lead);

        return response()->json([
            'data' => $lead->load([
                'stage',
                'branch:id,name',
                'contact:id,first_name,last_name,phone_primary',
                'convertedContact:id,first_name,last_name,phone_primary',
                'assignedUser:id,name',
                'creator:id,name',
                'activities.user:id,name',
            ]),
        ]);
    }

    public function update(Request $request, Lead $lead): JsonResponse
    {
        $this->authorize('update', $lead);

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:200'],
            'contact_name' => ['nullable', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'source' => ['sometimes', 'string', 'in:call,website,instagram,referral,ivr,manual,campaign,other'],
            'stage_id' => ['sometimes', 'integer', 'exists:lead_stages,id'],
            'stage_note' => ['nullable', 'string', 'max:500'],
            'assigned_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'value_amount' => ['nullable', 'numeric', 'min:0'],
            'priority' => ['sometimes', 'string', 'in:low,medium,high,urgent'],
            'next_follow_up_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
            'lost_reason' => ['nullable', 'string', 'max:255'],
        ]);

        $lead = $this->pipeline->updateLead($lead, $validated, $request->user());

        return response()->json([
            'message' => 'سرنخ به‌روزرسانی شد.',
            'data' => $lead,
        ]);
    }

    public function destroy(Request $request, Lead $lead): JsonResponse
    {
        $this->authorize('delete', $lead);

        $lead->delete();

        return response()->json(['message' => 'سرنخ حذف شد.']);
    }

    public function moveStage(Request $request, Lead $lead): JsonResponse
    {
        $this->authorize('update', $lead);

        $validated = $request->validate([
            'stage_id' => ['required', 'integer', 'exists:lead_stages,id'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $stage = LeadStage::findOrFail((int) $validated['stage_id']);
        $lead = $this->pipeline->moveToStage($lead, $stage, $request->user(), $validated['note'] ?? null);

        return response()->json([
            'message' => "مرحله سرنخ به «{$stage->name}» تغییر کرد.",
            'data' => $lead,
        ]);
    }

    public function addActivity(Request $request, Lead $lead): JsonResponse
    {
        $this->authorize('update', $lead);

        $validated = $request->validate([
            'type' => ['nullable', 'string', 'in:note,call,sms,meeting,task'],
            'title' => ['nullable', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:5000'],
            'next_follow_up_at' => ['nullable', 'date'],
        ]);

        if (empty($validated['title']) && empty($validated['description'])) {
            return response()->json([
                'message' => 'عنوان یا شرح فعالیت الزامی است.',
                'errors' => ['description' => ['عنوان یا شرح فعالیت الزامی است.']],
            ], 422);
        }

        $activity = $this->pipeline->addActivity($lead, $validated, $request->user());

        return response()->json([
            'message' => 'فعالیت برای سرنخ ثبت شد.',
            'data' => $activity,
            'lead' => $lead->fresh(['stage', 'assignedUser:id,name', 'activities.user:id,name']),
        ], 201);
    }

    public function convert(Request $request, Lead $lead): JsonResponse
    {
        $this->authorize('convert', $lead);

        $contact = $this->pipeline->convertToContact($lead, $request->user());

        return response()->json([
            'message' => 'سرنخ با موفقیت به مشتری تبدیل شد.',
            'contact' => $contact,
            'data' => $lead->fresh(['stage', 'assignedUser:id,name', 'convertedContact:id,first_name,last_name,phone_primary', 'activities.user:id,name']),
        ]);
    }

    /**
     * @return array<string, array<int, string>>
     */
    private function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:200'],
            'contact_name' => ['nullable', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'source' => ['nullable', 'string', 'in:call,website,instagram,referral,ivr,manual,campaign,other'],
            'stage_id' => ['nullable', 'integer', 'exists:lead_stages,id'],
            'assigned_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'value_amount' => ['nullable', 'numeric', 'min:0'],
            'priority' => ['nullable', 'string', 'in:low,medium,high,urgent'],
            'next_follow_up_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
            'contact_id' => ['nullable', 'integer', 'exists:contacts,id'],
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
        ];
    }
}
