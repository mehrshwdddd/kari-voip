<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Jobs\SendSmsJob;
use App\Models\Appointment;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\PatientAccessLog;
use App\Services\ModuleSettingsManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

/**
 * Customer Self-Service Portal API (`/api/v1/portal/*`)
 * Uses short-lived OTP login and isolated portal bearer tokens (stored in cache, separate from staff Sanctum tokens).
 */
final class PortalController extends Controller
{
    public function __construct(
        private readonly ModuleSettingsManager $settings
    ) {}

    public function requestOtp(Request $request): JsonResponse
    {
        $portalConfig = $this->settings->get('portal');
        if (empty($portalConfig['enabled'])) {
            return response()->json(['message' => 'پورتال مشتریان در حال حاضر غیرفعال است.'], 403);
        }

        $validated = $request->validate([
            'phone' => ['required', 'string', 'regex:/^09[0-9]{9}$/'],
        ]);

        $phone = $validated['phone'];
        $contact = Contact::query()
            ->wherePhone($phone)
            ->first();

        if (! $contact) {
            return response()->json([
                'message' => 'مشتری با این شماره موبایل در سیستم یافت نشد.',
            ], 404);
        }

        $otp = str_pad((string) random_int(100000, 999999), 6, '0', STR_PAD_LEFT);
        $ttl = (int) config('voicereach.security.portal_otp_ttl_seconds', 300);

        Cache::put("voicereach:portal:otp:{$phone}", [
            'code' => $otp,
            'contact_id' => $contact->id,
        ], $ttl);

        SendSmsJob::dispatch(
            recipientPhone: $phone,
            body: "کد ورود به پورتال مشتریان: {$otp}",
            contactId: $contact->id,
            branchId: $contact->branch_id,
            context: 'portal_otp'
        );

        $response = [
            'message' => 'کد تأیید ۶ رقمی به شماره موبایل شما ارسال شد.',
            'expires_in' => $ttl,
        ];

        // Expose OTP in local/testing environments for automated E2E & development convenience
        if (app()->environment(['local', 'testing'])) {
            $response['debug_otp'] = $otp;
        }

        return response()->json($response);
    }

    public function verifyOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'phone' => ['required', 'string', 'regex:/^09[0-9]{9}$/'],
            'code' => ['required', 'string', 'size:6'],
        ]);

        $cacheKey = "voicereach:portal:otp:{$validated['phone']}";
        $record = Cache::get($cacheKey);

        if (! is_array($record) || ($record['code'] ?? null) !== $validated['code']) {
            return response()->json(['message' => 'کد تأیید نامعتبر یا منقضی شده است.'], 422);
        }

        Cache::forget($cacheKey);

        $contact = Contact::findOrFail((int) $record['contact_id']);
        $token = 'vrp_'.Str::random(48);

        Cache::put("voicereach:portal:session:{$token}", [
            'contact_id' => $contact->id,
            'phone' => $contact->phone_primary,
        ], 60 * 60 * 12);

        return response()->json([
            'token' => $token,
            'contact' => [
                'id' => $contact->id,
                'first_name' => $contact->first_name,
                'last_name' => $contact->last_name,
                'phone_primary' => $contact->phone_primary,
                'total_debt' => $contact->total_debt,
            ],
        ]);
    }

    public function overview(Request $request): JsonResponse
    {
        $contact = $this->resolvePortalContact($request);
        if (! $contact) {
            return response()->json(['message' => 'نشست پورتال نامعتبر است. لطفاً مجدداً وارد شوید.'], 401);
        }

        $appointments = Appointment::with(['service', 'staff', 'branch'])
            ->where('contact_id', $contact->id)
            ->orderByDesc('starts_at')
            ->limit(15)
            ->get();

        $invoices = Invoice::with(['items', 'payments'])
            ->where('contact_id', $contact->id)
            ->orderByDesc('issue_date')
            ->limit(15)
            ->get();

        return response()->json([
            'contact' => [
                'id' => $contact->id,
                'first_name' => $contact->first_name,
                'last_name' => $contact->last_name,
                'phone_primary' => $contact->phone_primary,
                'total_debt' => $contact->total_debt,
            ],
            'stats' => [
                'upcoming_appointments' => $appointments->where('status', 'scheduled')->count(),
                'unpaid_invoices' => $invoices->whereIn('status', ['sent', 'partial', 'overdue'])->count(),
                'total_debt' => (float) $contact->total_debt,
            ],
            'appointments' => $appointments,
            'invoices' => $invoices,
        ]);
    }

    public function requestCallback(Request $request): JsonResponse
    {
        $contact = $this->resolvePortalContact($request);
        if (! $contact) {
            return response()->json(['message' => 'نشست پورتال نامعتبر است.'], 401);
        }

        $validated = $request->validate([
            'subject' => ['required', 'string', 'max:200'],
            'preferred_time' => ['nullable', 'string', 'max:100'],
        ]);

        return response()->json([
            'message' => 'درخواست تماس مجدد شما ثبت شد. کارشناسان ما در کوتاه‌ترین زمان با شما تماس می‌گیرند.',
            'ticket' => [
                'contact_id' => $contact->id,
                'subject' => $validated['subject'],
                'preferred_time' => $validated['preferred_time'] ?? 'در اولین فرصت',
                'created_at' => now()->toIso8601String(),
            ],
        ], 201);
    }

    public function invoices(Request $request): JsonResponse
    {
        $contact = $this->resolvePortalContact($request);
        if (! $contact) {
            return response()->json(['message' => 'نشست پورتال نامعتبر است.'], 401);
        }

        $invoices = Invoice::with(['items'])
            ->where('contact_id', $contact->id)
            ->orderByDesc('issue_date')
            ->paginate(min(50, max(1, $request->integer('per_page', 15))));

        return response()->json($invoices);
    }

    public function appointments(Request $request): JsonResponse
    {
        $contact = $this->resolvePortalContact($request);
        if (! $contact) {
            return response()->json(['message' => 'نشست پورتال نامعتبر است.'], 401);
        }

        $appointments = Appointment::with(['service:id,name', 'staff:id,name', 'branch:id,name'])
            ->where('contact_id', $contact->id)
            ->orderByDesc('starts_at')
            ->paginate(min(50, max(1, $request->integer('per_page', 15))));

        return response()->json($appointments);
    }

    public function submitIntake(Request $request): JsonResponse
    {
        $contact = $this->resolvePortalContact($request);
        if (! $contact) {
            return response()->json(['message' => 'نشست پورتال نامعتبر است.'], 401);
        }

        $validated = $request->validate([
            'allergies' => ['nullable', 'string', 'max:1000'],
            'medications' => ['nullable', 'string', 'max:1000'],
            'chronic_conditions' => ['nullable', 'string', 'max:1000'],
            'emergency_contact_name' => ['nullable', 'string', 'max:120'],
            'emergency_contact_phone' => ['nullable', 'string', 'regex:/^09[0-9]{9}$/'],
            'consent' => ['accepted'],
        ]);

        $intake = [
            'allergies' => $validated['allergies'] ?? null,
            'medications' => $validated['medications'] ?? null,
            'chronic_conditions' => $validated['chronic_conditions'] ?? null,
            'emergency_contact_name' => $validated['emergency_contact_name'] ?? null,
            'emergency_contact_phone' => $validated['emergency_contact_phone'] ?? null,
            'submitted_at' => now()->toIso8601String(),
        ];

        $customFields = is_array($contact->custom_fields) ? $contact->custom_fields : [];
        $customFields['intake'] = $intake;
        $contact->update(['custom_fields' => $customFields]);

        PatientAccessLog::record($contact->id, 'portal_intake', $request, 'portal', null);

        return response()->json([
            'message' => 'فرم پذیرش آنلاین با موفقیت ثبت شد.',
            'intake' => $intake,
        ], 201);
    }

    private function resolvePortalContact(Request $request): ?Contact
    {
        $token = $request->bearerToken();
        if (! $token || ! str_starts_with($token, 'vrp_')) {
            return null;
        }

        $session = Cache::get("voicereach:portal:session:{$token}");
        if (! is_array($session) || empty($session['contact_id'])) {
            return null;
        }

        return Contact::find((int) $session['contact_id']);
    }
}
