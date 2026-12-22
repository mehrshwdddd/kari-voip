<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\ClinicalVisit;
use App\Models\Contact;
use App\Models\PatientAccessLog;
use App\Support\DataScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Light EMR Controller with strict clinical role isolation and mandatory audit logging.
 * Receptionists without `emr.view` are blocked with 403 Forbidden.
 */
final class ClinicalVisitController extends Controller
{
    public function index(Request $request, Contact $contact): JsonResponse
    {
        $user = $request->user();
        if (! $user->hasRole('owner') && ! $user->can('emr.view')) {
            return response()->json([
                'message' => 'دسترسی به جزئیات بالینی (EMR) صرفاً برای پزشکان و کادر درمان مجاز است.',
            ], 403);
        }

        DataScope::requireBranch($user, $contact->branch_id, 'emr', 'شما به پرونده بالینی این بیمار دسترسی ندارید.');

        PatientAccessLog::record($contact->id, 'clinical_view', $request, 'clinical_visits');

        $visits = ClinicalVisit::with(['doctor:id,name', 'appointment:id,booking_number,starts_at'])
            ->where('contact_id', $contact->id)
            ->latest()
            ->get();

        return response()->json(['data' => $visits]);
    }

    public function store(Request $request, Contact $contact): JsonResponse
    {
        $user = $request->user();
        if (! $user->hasRole('owner') && ! $user->can('emr.manage')) {
            return response()->json([
                'message' => 'شما مجوز ثبت یا ویرایش پرونده بالینی بیمار را ندارید.',
            ], 403);
        }

        DataScope::requireBranch($user, $contact->branch_id, 'emr', 'شما به پرونده بالینی این بیمار دسترسی ندارید.');

        $validated = $request->validate([
            'appointment_id' => ['nullable', 'exists:appointments,id'],
            'visit_type' => ['nullable', 'string', 'in:first_visit,follow_up,consultation,procedure'],
            'chief_complaint' => ['required', 'string', 'max:2000'],
            'history' => ['nullable', 'string', 'max:4000'],
            'examination' => ['nullable', 'string', 'max:4000'],
            'diagnosis' => ['nullable', 'string', 'max:2000'],
            'treatment_plan' => ['nullable', 'string', 'max:4000'],
            'follow_up_instructions' => ['nullable', 'string', 'max:2000'],
            'attachments' => ['nullable', 'array'],
        ]);

        if (! empty($validated['appointment_id'])) {
            $appointment = Appointment::findOrFail($validated['appointment_id']);
            if ((int) $appointment->contact_id !== (int) $contact->id) {
                abort(422, 'نوبت انتخاب‌شده متعلق به این بیمار نیست.');
            }
            DataScope::requireBranch($user, $appointment->branch_id, 'appointments');
        }

        $visit = ClinicalVisit::create([
            ...$validated,
            'branch_id' => $contact->branch_id ?? $user->branch_id,
            'contact_id' => $contact->id,
            'doctor_id' => $user->id,
            'visit_type' => $validated['visit_type'] ?? 'consultation',
            'version' => 1,
            'created_by' => $user->id,
        ]);

        PatientAccessLog::record($contact->id, 'edit', $request, 'clinical_visit', $visit->id);

        return response()->json([
            'message' => 'گزارش ویزیت بالینی با موفقیت ثبت شد.',
            'data' => $visit->load('doctor:id,name'),
        ], 201);
    }

    public function update(Request $request, ClinicalVisit $clinicalVisit): JsonResponse
    {
        $user = $request->user();
        if (! $user->hasRole('owner') && ! $user->can('emr.manage')) {
            return response()->json(['message' => 'عدم دسترسی به ویرایش پرونده بالینی.'], 403);
        }

        $contact = Contact::findOrFail($clinicalVisit->contact_id);
        DataScope::requireBranch($user, $clinicalVisit->branch_id ?? $contact->branch_id, 'emr', 'شما به پرونده بالینی این بیمار دسترسی ندارید.');

        $validated = $request->validate([
            'chief_complaint' => ['sometimes', 'required', 'string', 'max:2000'],
            'history' => ['nullable', 'string', 'max:4000'],
            'examination' => ['nullable', 'string', 'max:4000'],
            'diagnosis' => ['nullable', 'string', 'max:2000'],
            'treatment_plan' => ['nullable', 'string', 'max:4000'],
            'follow_up_instructions' => ['nullable', 'string', 'max:2000'],
        ]);

        $clinicalVisit->update([
            ...$validated,
            'version' => ((int) $clinicalVisit->version) + 1,
        ]);

        PatientAccessLog::record($clinicalVisit->contact_id, 'edit', $request, 'clinical_visit', $clinicalVisit->id);

        return response()->json([
            'message' => 'پرونده بالینی به‌روزرسانی و نسخه‌بندی شد.',
            'data' => $clinicalVisit->fresh('doctor:id,name'),
        ]);
    }

    public function accessLogs(Request $request, Contact $contact): JsonResponse
    {
        $user = $request->user();
        if (! $user->hasRole('owner') && ! $user->hasRole('branch_manager') && ! $user->can('emr.view')) {
            return response()->json([
                'message' => 'دسترسی به گزارش‌های نظارتی پرونده بالینی صرفاً برای مدیران و کادر درمان مجاز است.',
            ], 403);
        }

        DataScope::requireBranch($user, $contact->branch_id, 'emr', 'شما به گزارش‌های این بیمار دسترسی ندارید.');

        $logs = PatientAccessLog::with('user:id,name,email')
            ->where('contact_id', $contact->id)
            ->latest('created_at')
            ->limit(100)
            ->get();

        return response()->json(['data' => $logs]);
    }
}
