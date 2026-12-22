<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\ContactInsurance;
use App\Models\Insurance;
use App\Models\Invoice;
use App\Services\Billing\Money;
use App\Support\DataScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class InsuranceController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => Insurance::orderBy('name')->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorizeInsuranceAdmin($request);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'code' => ['required', 'string', 'max:40', 'unique:insurances,code'],
            'coverage_percent' => ['required', 'numeric', 'min:0', 'max:100'],
            'max_coverage_amount' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $insurance = Insurance::create([
            'name' => $validated['name'],
            'code' => strtoupper($validated['code']),
            'coverage_percent' => $validated['coverage_percent'],
            'max_coverage_amount' => $validated['max_coverage_amount'] ?? 0,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return response()->json(['success' => true, 'data' => $insurance], 201);
    }

    public function update(Request $request, Insurance $insurance): JsonResponse
    {
        $this->authorizeInsuranceAdmin($request);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'coverage_percent' => ['sometimes', 'required', 'numeric', 'min:0', 'max:100'],
            'max_coverage_amount' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $insurance->update($validated);

        return response()->json(['success' => true, 'data' => $insurance->fresh()]);
    }

    public function destroy(Request $request, Insurance $insurance): JsonResponse
    {
        $this->authorizeInsuranceAdmin($request);
        $insurance->delete();

        return response()->json(['success' => true, 'message' => 'بیمه حذف شد.']);
    }

    public function attachToContact(Request $request, Contact $contact): JsonResponse
    {
        $this->authorizeInsuranceAdmin($request);
        DataScope::requireBranch($request->user(), $contact->branch_id, 'contacts', 'شما به اطلاعات این مشتری دسترسی ندارید.');

        $validated = $request->validate([
            'insurance_id' => ['required', 'exists:insurances,id'],
            'policy_number' => ['nullable', 'string', 'max:80'],
            'expires_at' => ['nullable', 'date'],
        ]);

        $link = ContactInsurance::updateOrCreate(
            ['contact_id' => $contact->id, 'insurance_id' => $validated['insurance_id']],
            ['policy_number' => $validated['policy_number'] ?? null, 'expires_at' => $validated['expires_at'] ?? null]
        );

        return response()->json(['success' => true, 'data' => $link->load('insurance')], 201);
    }

    public function applyToInvoice(Request $request, Invoice $invoice): JsonResponse
    {
        $this->authorize('update', $invoice);

        $validated = $request->validate([
            'insurance_id' => ['required', 'exists:insurances,id'],
        ]);

        $insurance = Insurance::findOrFail($validated['insurance_id']);
        if (! $insurance->is_active) {
            return response()->json(['success' => false, 'message' => 'این بیمه فعال نیست.'], 422);
        }

        $hasPolicy = ContactInsurance::where('contact_id', $invoice->contact_id)
            ->where('insurance_id', $insurance->id)
            ->where(function ($q): void {
                $q->whereNull('expires_at')->orWhereDate('expires_at', '>=', now()->toDateString());
            })
            ->exists();

        if (! $hasPolicy) {
            return response()->json(['success' => false, 'message' => 'برای این مشتری بیمه‌نامه معتبر ثبت نشده است.'], 422);
        }

        $totalMinor = Money::toMinor($invoice->total_amount);
        $paidMinor = Money::toMinor($invoice->paid_amount);
        $remainingBefore = max(0, $totalMinor - $paidMinor);
        $percentBps = (int) round(((float) $insurance->coverage_percent) * 100);
        $percentCoverage = intdiv($totalMinor * $percentBps, 10000);
        $maxCoverage = Money::toMinor($insurance->max_coverage_amount);
        $coverageMinor = min($percentCoverage, $remainingBefore, $maxCoverage > 0 ? $maxCoverage : $remainingBefore);

        if ($coverageMinor <= 0) {
            return response()->json(['success' => false, 'message' => 'مبلغ قابل پوشش بیمه صفر است.'], 422);
        }

        $invoice->update([
            'insurance_id' => $insurance->id,
            'insurance_coverage_amount' => Money::format($coverageMinor),
            'remaining_amount' => Money::format($remainingBefore - $coverageMinor),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'سهم بیمه روی فاکتور اعمال شد.',
            'data' => $invoice->fresh(),
        ]);
    }

    private function authorizeInsuranceAdmin(Request $request): void
    {
        $user = $request->user();
        abort_unless(
            $user && ($user->hasRole('owner') || $user->can('invoices.settings.manage') || $user->can('settings.manage')),
            403,
            'شما مجوز مدیریت بیمه‌ها را ندارید.'
        );
    }
}
