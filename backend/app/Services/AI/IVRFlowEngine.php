<?php

namespace App\Services\AI;

use App\Enums\CallDirectionEnum;
use App\Enums\CallStatusEnum;
use App\Enums\CallTypeEnum;
use App\Enums\ContactSourceEnum;
use App\Enums\ContactStatusEnum;
use App\Models\Appointment;
use App\Models\AuditLog;
use App\Models\Call;
use App\Models\Contact;
use App\Models\IvrFlow;
use App\Models\IvrSession;
use App\Models\Lead;
use App\Models\Service;
use App\Models\Staff;
use App\Services\AI\Contracts\AIAdapterInterface;
use App\Services\Booking\BookingEngineV4Service;
use App\Services\Campaign\DNCChecker;
use App\Services\CRM\LeadPipelineService;
use App\Services\Medical\ClinicalSafetyGuardService;
use App\Services\Messaging\SmsManager;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class IVRFlowEngine
{
    public function __construct(
        private readonly AIAdapterInterface $aiAdapter,
        private readonly IntentDetector $intentDetector,
        private readonly BookingEngineV4Service $bookingEngine,
        private readonly SmsManager $smsManager,
        private readonly ClinicalSafetyGuardService $clinicalSafetyGuard,
        private readonly LeadPipelineService $leadPipeline,
        private readonly VoiceGuardrailService $guardrail = new VoiceGuardrailService
    ) {}

    /**
     * Process an inbound AI Receptionist interaction step (Persian speech or DTMF)
     * with stateful multi-turn session memory and OWASP LLM01/ASI01 voice guardrails.
     *
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     */
    public function processInteraction(array $input): array
    {
        $callerNumber = DNCChecker::normalizePhone((string) ($input['caller_number'] ?? '09121112233'));
        $utterance = trim((string) ($input['utterance'] ?? ''));
        $dtmf = isset($input['dtmf']) && $input['dtmf'] !== '' ? (string) $input['dtmf'] : null;
        $flowId = isset($input['flow_id']) ? (int) $input['flow_id'] : null;
        $sessionKey = trim((string) ($input['session_key'] ?? '')) ?: 'ivr_sess_'.Str::lower(Str::random(10));
        $requireVerification = (bool) ($input['require_verification'] ?? false);
        $verifiedPin = isset($input['verified_pin']) ? trim((string) $input['verified_pin']) : null;

        // 0. OWASP LLM01 / ASI01 Voice Guardrail Inspection
        $guardrailCheck = $this->guardrail->inspect($utterance);
        if ($guardrailCheck['blocked']) {
            AuditLog::create([
                'user_id' => null,
                'event_type' => 'ai_prompt_injection_blocked',
                'model_type' => IvrSession::class,
                'model_id' => null,
                'old_values' => null,
                'new_values' => [
                    'caller_number' => $callerNumber,
                    'risk_code' => $guardrailCheck['risk_code'],
                    'utterance' => mb_substr($utterance, 0, 300),
                ],
                'ip_address' => request()?->ip(),
                'user_agent' => request()?->userAgent(),
                'created_at' => now(),
            ]);

            $tts = $this->aiAdapter->synthesizeSpeech((string) $guardrailCheck['safe_reply']);

            return [
                'session_key' => $sessionKey,
                'intent' => 'guardrail_blocked',
                'intent_label' => 'مسدودشده توسط سپر امنیتی هوش مصنوعی',
                'confidence' => 1.0,
                'entities' => [],
                'reply_text' => $guardrailCheck['safe_reply'],
                'tts_audio' => $tts,
                'current_node_id' => 'node_guardrail_blocked',
                'actions_taken' => ["مسدودسازی امنیتی ({$guardrailCheck['risk_code']}) و ثبت در لاگ ممیزی"],
                'guardrail' => $guardrailCheck,
                'turn_count' => 1,
            ];
        }

        // 0.5 Mandatory Clinical Safety Guard: no diagnosis/prescription, immediate human handoff.
        $safetyCheck = $this->clinicalSafetyGuard->evaluate($utterance);
        $blockedBySafety = ! $safetyCheck['safe_for_ai'];

        // Load multi-turn conversational memory from Cache/Redis (15-minute TTL)
        $memoryCacheKey = "ivr_memory:{$sessionKey}";
        /** @var array<string, mixed> $memory */
        $memory = Cache::get($memoryCacheKey, [
            'turns' => [],
            'last_intent' => null,
            'entities' => [],
            'last_appointment_id' => null,
        ]);

        $flow = $flowId
            ? IvrFlow::find($flowId)
            : (IvrFlow::where('is_active', true)->latest()->first() ?? IvrFlow::latest()->first());

        // 1. Find or create Lead/Contact in Customer 360
        $contact = Contact::firstOrCreate(
            ['phone_primary' => $callerNumber],
            [
                'first_name' => 'مخاطب هوشمند',
                'last_name' => substr($callerNumber, -4),
                'status' => ContactStatusEnum::ACTIVE,
                'source' => ContactSourceEnum::CALL,
            ]
        );

        // 2. Detect Intent & Entities from Persian Speech / DTMF and merge with multi-turn memory
        $actionsTaken = [];
        $otpRequired = false;

        if ($blockedBySafety) {
            $intent = match ($safetyCheck['action']) {
                'handoff_emergency' => 'emergency_handoff',
                'block_clinical_advice' => 'clinical_advice_blocked',
                default => 'human_transfer',
            };
            $label = match ($intent) {
                'emergency_handoff' => 'ارجاع فوری اورژانس به اپراتور انسانی',
                'clinical_advice_blocked' => 'مسدودسازی توصیه پزشکی توسط سپر ایمنی',
                default => 'ارجاع به اپراتور انسانی',
            };
            $detected = ['intent' => $intent, 'label' => $label, 'confidence' => 1.0, 'entities' => []];
            $entities = [];
            $replyText = (string) $safetyCheck['safe_persian_reply'];
            $actionsTaken[] = "سپر ایمنی بالینی ({$safetyCheck['category']}) — تماس به اپراتور انسانی ارجاع شد";
        } else {
            $detected = $this->intentDetector->detect($utterance, $dtmf);
            $aiResult = $this->aiAdapter->detectIntentAndEntities($utterance, [
                'dtmf' => $dtmf,
                'memory' => $memory,
            ]);
            $intent = $detected['intent'];
            $entities = array_merge($memory['entities'] ?? [], array_filter($detected['entities'], fn ($v) => $v !== null && $v !== ''));

            // Multi-turn follow-up resolution: if caller provides a new time/date after an appointment turn, carry forward booking intent
            if (
                in_array($intent, ['general_greeting', 'general_inquiry', 'unknown'], true)
                && ($memory['last_intent'] ?? null) === 'book_appointment'
                && (! empty($detected['entities']['time_hint']) || ! empty($detected['entities']['date_hint']))
            ) {
                $intent = 'book_appointment';
            }

            $replyText = $aiResult['reply'];
        }

        // Update Contact name if caller introduced themselves in Persian
        if (! empty($entities['customer_name'])) {
            $nameParts = explode(' ', (string) $entities['customer_name'], 2);
            $contact->update([
                'first_name' => $nameParts[0],
                'last_name' => $nameParts[1] ?? $contact->last_name,
            ]);
            $actionsTaken[] = "به‌روزرسانی نام مخاطب در پرونده ۳۶۰ به «{$entities['customer_name']}»";
        }

        // 3. Create or update Call & IvrSession audit records
        $call = Call::create([
            'contact_id' => $contact->id,
            'branch_id' => $contact->branch_id,
            'caller_number' => $callerNumber,
            'callee_number' => '02188889999',
            'direction' => CallDirectionEnum::INBOUND,
            'type' => CallTypeEnum::IVR,
            'status' => in_array($intent, ['human_transfer', 'emergency_handoff'], true) ? CallStatusEnum::TRANSFERRED : CallStatusEnum::ENDED,
            'voip_provider' => 'ai_ivr',
            'voip_call_id' => 'ivr_'.uniqid(),
            'started_at' => now(),
            'answered_at' => now(),
            'ended_at' => now()->addSeconds(22),
            'duration_seconds' => 22,
            'disposition' => "منشی هوشمند: {$detected['label']}",
            'disposition_note' => $utterance !== '' ? "گفتار مشتری: {$utterance}" : "ورودی کلید: {$dtmf}",
            'transfer_to' => in_array($intent, ['human_transfer', 'emergency_handoff'], true) ? '101' : null,
            'transferred_at' => in_array($intent, ['human_transfer', 'emergency_handoff'], true) ? now() : null,
        ]);

        // 4. Execute Autonomous AI Receptionist Actions
        if ($blockedBySafety) {
            // Clinical safety guard already prepared the safe reply; no autonomous action is allowed.
        } elseif ($intent === 'book_appointment') {
            $service = Service::where('is_active', true)->first() ?? Service::create([
                'name' => 'مشاوره و ویزیت تخصصی',
                'duration_minutes' => 30,
                'buffer_minutes' => 10,
                'price' => 500000,
                'is_active' => true,
            ]);

            $staff = Staff::where('is_active', true)->first() ?? Staff::create([
                'name' => 'دکتر نادری',
                'title' => 'متخصص',
                'is_active' => true,
            ]);

            $targetDate = ! empty($entities['date_hint'])
                ? (string) $entities['date_hint']
                : now()->addDay()->toDateString();

            $targetTime = ! empty($entities['time_hint'])
                ? (str_contains((string) $entities['time_hint'], ':') ? (string) $entities['time_hint'] : "{$entities['time_hint']}:00")
                : '10:00';

            $startsAt = Carbon::parse("{$targetDate} {$targetTime}", 'Asia/Tehran');
            $existingAppointmentId = ! empty($memory['last_appointment_id']) ? (int) $memory['last_appointment_id'] : null;

            $appointment = DB::transaction(function () use ($staff, $service, $startsAt, $contact, $call, $existingAppointmentId) {
                // Same real DB row lock used by AppointmentController and SlotHold.
                Staff::whereKey($staff->id)->lockForUpdate()->first();

                $slotCheck = $this->bookingEngine->checkSlot($staff, $service, $startsAt, $existingAppointmentId);
                if (! $slotCheck['available']) {
                    return null;
                }

                // Multi-turn reschedule: if caller already booked an appointment in this same session, update its time
                if ($existingAppointmentId) {
                    $existing = Appointment::find($existingAppointmentId);
                    if ($existing && $existing->contact_id === $contact->id) {
                        $existing->update([
                            'starts_at' => $startsAt,
                            'ends_at' => $startsAt->copy()->addMinutes($service->duration_minutes),
                            'status' => 'rescheduled',
                            'notes' => 'تغییر ساعت نوبت توسط منشی هوشمند (مکالمه چندنوبتی)',
                        ]);

                        return $existing->fresh();
                    }
                }

                return Appointment::create([
                    'branch_id' => $contact->branch_id,
                    'contact_id' => $contact->id,
                    'service_id' => $service->id,
                    'staff_id' => $staff->id,
                    'status' => 'confirmed',
                    'starts_at' => $startsAt,
                    'ends_at' => $startsAt->copy()->addMinutes($service->duration_minutes),
                    'duration_minutes' => $service->duration_minutes,
                    'price' => $service->price,
                    'total_amount' => $service->price,
                    'source' => 'call',
                    'call_id' => $call->id,
                    'notes' => 'رزرو خودکار توسط منشی هوشمند (AI IVR)',
                ]);
            });

            if (! $appointment) {
                $replyText = 'متاسفانه زمان انتخابی قابل رزرو نیست. لطفاً ساعت یا تاریخ دیگری اعلام کنید.';
                $actionsTaken[] = 'عدم رزرو نوبت به دلیل تکمیل ظرفیت یا تداخل زمانی';
            } else {
                $memory['last_appointment_id'] = $appointment->id;
                $bookedTime = $appointment->starts_at->format('H:i');

                $smsBody = "{$contact->full_name} عزیز، نوبت «{$service->name}» شما توسط منشی هوشمند برای ساعت {$bookedTime} ثبت شد. کد نوبت: {$appointment->booking_number}";
                $this->smsManager->sendSms($callerNumber, $smsBody, $contact->id, null, [
                    'reference_type' => 'appointment',
                    'reference_id' => $appointment->id,
                ]);

                $replyText = "نوبت «{$service->name}» با {$staff->name} برای ساعت {$bookedTime} با کد {$appointment->booking_number} ثبت و پیامک تایید برایتان ارسال شد.";
                $actionsTaken[] = "رزرو خودکار نوبت شماره {$appointment->booking_number}";
                $actionsTaken[] = "ارسال پیامک تایید رزرو به {$callerNumber}";
            }
        } elseif ($intent === 'support_ticket') {
            $contact->notesList()->create([
                'user_id' => 1,
                'content' => "تیکت پشتیبانی ثبت‌شده توسط منشی هوشمند: {$utterance}",
                'type' => 'task',
                'is_pinned' => true,
            ]);
            $actionsTaken[] = 'ایجاد تیکت پشتیبانی سنجاق‌شده در پرونده مشتری';
        } elseif ($intent === 'lead_inquiry') {
            $contact->notesList()->create([
                'user_id' => 1,
                'content' => "سرنخ فروش (Lead) دریافت‌شده توسط منشی هوشمند: {$utterance}",
                'type' => 'follow_up',
                'is_pinned' => true,
            ]);

            $existingLead = Lead::where('phone', $callerNumber)->where('status', 'open')->first();
            if ($existingLead) {
                $this->leadPipeline->addActivity($existingLead, [
                    'type' => 'note',
                    'title' => 'پیگیری جدید از منشی هوشمند',
                    'description' => $utterance,
                ], null);
            } else {
                $this->leadPipeline->createLead([
                    'branch_id' => $contact->branch_id,
                    'contact_id' => $contact->id,
                    'title' => 'سرنخ فروش از منشی هوشمند',
                    'contact_name' => $contact->full_name,
                    'phone' => $callerNumber,
                    'source' => 'ivr',
                    'notes' => $utterance,
                ], null);
            }
            $actionsTaken[] = 'ثبت سرنخ فروش (Lead) در قیف فروش و پیگیری در CRM';
        } elseif ($intent === 'human_transfer') {
            $actionsTaken[] = 'انتقال زنده تماس به صف منشی انسانی (داخلی ۱۰۱)';
        } elseif ($intent === 'billing_inquiry') {
            // Real one-time-code verification before disclosing any financial data (OWASP ASI03).
            $otpCacheKey = "ivr_finance_otp:{$sessionKey}:{$callerNumber}";
            $otpRecord = Cache::get($otpCacheKey);

            if ($verifiedPin !== null && $verifiedPin !== '' && is_array($otpRecord)) {
                $attempts = (int) ($otpRecord['attempts'] ?? 0) + 1;
                if ($attempts > 5) {
                    Cache::forget($otpCacheKey);
                    $replyText = 'تعداد تلاش‌های ناموفق زیاد بود. لطفاً دوباره درخواست کد تایید کنید.';
                    $actionsTaken[] = 'قفل موقت احراز هویت مالی پس از ۵ تلاش ناموفق';
                } elseif (hash_equals((string) $otpRecord['hash'], hash('sha256', $verifiedPin))) {
                    Cache::forget($otpCacheKey);
                    $debt = number_format((float) $contact->total_debt);
                    $credit = number_format((float) $contact->credit_balance);
                    $replyText = "احراز هویت تایید شد. مانده بدهی فعلی شما {$debt} تومان و اعتبار کیف پول شما {$credit} تومان می‌باشد.";
                    $actionsTaken[] = 'اعلام صوتی وضعیت کیف پول و صورت‌حساب پس از احراز هویت با کد یکبارمصرف';
                } else {
                    $otpRecord['attempts'] = $attempts;
                    Cache::put($otpCacheKey, $otpRecord, now()->addMinutes(5));
                    $replyText = 'کد تایید واردشده اشتباه است. لطفاً دوباره تلاش کنید.';
                    $actionsTaken[] = 'رد کد تایید مالی نامعتبر';
                }
            } elseif (is_array($otpRecord) && $otpRecord !== []) {
                $otpRequired = true;
                $replyText = 'برای اعلام اطلاعات مالی، لطفاً کد ۶ رقمی پیامک‌شده را وارد نمایید.';
                $actionsTaken[] = 'درخواست کد تایید یکبارمصرف پیش از اعلام اطلاعات مالی';
            } else {
                $otp = (string) random_int(100000, 999999);
                Cache::put($otpCacheKey, [
                    'hash' => hash('sha256', $otp),
                    'attempts' => 0,
                ], now()->addMinutes(5));
                $otpRequired = true;

                $this->smsManager->sendSms(
                    $callerNumber,
                    "کد تایید اطلاعات مالی VoiceReach: {$otp}",
                    $contact->id,
                    null,
                    ['reference_type' => 'ivr_finance_otp', 'reference_id' => $contact->id]
                );

                $replyText = 'برای اعلام اطلاعات مالی، یک کد تایید ۶ رقمی به شماره موبایل ثبت‌شده شما پیامک شد. لطفاً کد را وارد نمایید.';
                $actionsTaken[] = 'ارسال کد تایید یکبارمصرف برای احراز هویت مالی (OWASP ASI03)';
            }
        }

        // Persist updated multi-turn session memory (15-minute sliding TTL)
        $memory['turns'][] = [
            'utterance' => $utterance,
            'dtmf' => $dtmf,
            'intent' => $intent,
            'reply' => $replyText,
            'at' => now()->toIso8601String(),
        ];
        $memory['turns'] = array_slice($memory['turns'], -10);
        $memory['last_intent'] = $intent;
        $memory['entities'] = $entities;
        Cache::put($memoryCacheKey, $memory, now()->addMinutes(15));

        // 5. Generate Call Summary & Synthesize Persian TTS
        $summary = $this->aiAdapter->summarizeCall($utterance !== '' ? $utterance : $detected['label']);
        $tts = $this->aiAdapter->synthesizeSpeech($replyText);

        $matchedNodeId = $this->resolveTargetNodeId($flow, $intent);

        $ivrSession = IvrSession::create([
            'call_id' => $call->id,
            'flow_id' => $flow?->id,
            'current_node_id' => $matchedNodeId,
            'collected_data' => [
                'session_key' => $sessionKey,
                'turn_count' => count($memory['turns']),
                'utterance' => $utterance,
                'entities' => $entities,
                'actions_taken' => $actionsTaken,
                'summary' => $summary['summary'],
                'safety_guard' => $safetyCheck,
            ],
            'dtmf_input' => $dtmf,
            'intent_detected' => $intent,
            'language' => 'fa',
            'started_at' => now(),
            'ended_at' => now(),
            'status' => 'completed',
        ]);

        $call->update(['ivr_session_id' => $ivrSession->id]);

        return [
            'call_id' => $call->id,
            'session_id' => $ivrSession->id,
            'session_key' => $sessionKey,
            'turn_count' => count($memory['turns']),
            'intent' => $intent,
            'intent_label' => $detected['label'],
            'confidence' => $detected['confidence'],
            'entities' => $entities,
            'reply_text' => $replyText,
            'tts_audio' => $tts,
            'current_node_id' => $matchedNodeId,
            'actions_taken' => $actionsTaken,
            'guardrail' => $guardrailCheck,
            'safety_guard' => $safetyCheck,
            'otp_required' => $otpRequired,
            'summary' => $summary,
            'contact' => $contact->fresh(),
        ];
    }

    private function resolveTargetNodeId(?IvrFlow $flow, string $intent): string
    {
        if ($flow && is_array($flow->nodes)) {
            foreach ($flow->nodes as $node) {
                if (($node['data']['intent'] ?? '') === $intent || ($node['type'] ?? '') === $intent) {
                    return (string) ($node['id'] ?? 'node_'.$intent);
                }
            }
        }

        return 'node_'.$intent;
    }
}
