<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\TreatmentPlan;
use App\Models\TreatmentPlanItem;
use App\Services\Billing\Money;
use App\Support\DataScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class TreatmentPlanController extends Controller
{
    public function index(Request $request, Contact $contact): JsonResponse
    {
        $this->authorizeEmr($request, 'emr.view');
        DataScope::requireBranch($request->user(), $contact->branch_id, 'emr', 'شما به پرونده این بیمار دسترسی ندارید.');

        $plans = TreatmentPlan::with('items')
            ->where('contact_id', $contact->id)
            ->latest('id')
            ->get();

        return response()->json(['data' => $plans]);
    }

    public function store(Request $request, Contact $contact): JsonResponse
    {
        $this->authorizeEmr($request, 'emr.manage');
        DataScope::requireBranch($request->user(), $contact->branch_id, 'emr', 'شما به پرونده این بیمار دسترسی ندارید.');

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'notes' => ['nullable', 'string', 'max:4000'],
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.procedure_name' => ['required', 'string', 'max:200'],
            'items.*.service_id' => ['nullable', 'exists:services,id'],
            'items.*.tooth_number' => ['nullable', 'string', 'max:16'],
            'items.*.price' => ['required', 'numeric', 'min:0', 'max:1000000000'],
        ]);

        $plan = DB::transaction(function () use ($contact, $validated, $request): TreatmentPlan {
            $totalMinor = 0;
            $rows = [];
            foreach ($validated['items'] as $item) {
                $priceMinor = Money::toMinor($item['price']);
                $totalMinor += $priceMinor;
                $rows[] = [
                    'service_id' => $item['service_id'] ?? null,
                    'tooth_number' => $item['tooth_number'] ?? null,
                    'procedure_name' => $item['procedure_name'],
                    'status' => 'planned',
                    'price' => Money::format($priceMinor),
                ];
            }

            $plan = TreatmentPlan::create([
                'branch_id' => $contact->branch_id ?? $request->user()->branch_id,
                'contact_id' => $contact->id,
                'doctor_id' => $request->user()->id,
                'title' => $validated['title'],
                'status' => 'active',
                'total_amount' => Money::format($totalMinor),
                'notes' => $validated['notes'] ?? null,
            ]);

            $plan->items()->createMany($rows);

            return $plan;
        });

        return response()->json([
            'success' => true,
            'message' => 'طرح درمان ساختارمند ثبت شد.',
            'data' => $plan->load('items'),
        ], 201);
    }

    public function updateItem(Request $request, TreatmentPlanItem $item): JsonResponse
    {
        $this->authorizeEmr($request, 'emr.manage');

        $plan = TreatmentPlan::findOrFail($item->treatment_plan_id);
        $contact = Contact::findOrFail($plan->contact_id);
        DataScope::requireBranch($request->user(), $contact->branch_id, 'emr', 'شما به پرونده این بیمار دسترسی ندارید.');

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:planned,in_progress,completed,cancelled'],
        ]);

        $item->update(['status' => $validated['status']]);

        // Auto-complete the plan when every item is completed or cancelled.
        $remaining = TreatmentPlanItem::where('treatment_plan_id', $plan->id)
            ->whereIn('status', ['planned', 'in_progress'])
            ->count();
        if ($remaining === 0) {
            $plan->update(['status' => 'completed']);
        }

        return response()->json([
            'success' => true,
            'message' => 'وضعیت آیتم طرح درمان به‌روزرسانی شد.',
            'data' => $item->fresh(),
            'plan_status' => $plan->fresh()->status,
        ]);
    }

    private function authorizeEmr(Request $request, string $ability): void
    {
        $user = $request->user();
        abort_unless(
            $user && ($user->hasRole('owner') || $user->can($ability)),
            403,
            'دسترسی به طرح درمان صرفاً برای کادر درمان مجاز است.'
        );
    }
}
