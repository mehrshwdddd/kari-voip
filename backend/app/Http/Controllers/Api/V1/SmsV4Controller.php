<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\MessageLog;
use App\Models\MessageTemplate;
use App\Models\SmsProvider;
use App\Services\Messaging\MessageTemplateEngine;
use App\Services\Messaging\SmsManager;
use App\Support\DataScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

final class SmsV4Controller extends Controller
{
    public function __construct(
        private readonly SmsManager $smsManager,
        private readonly MessageTemplateEngine $templateEngine
    ) {}

    public function balance(Request $request): JsonResponse
    {
        abort_unless($request->user()?->can('sms.settings.manage'), 403, 'شما مجوز مشاهده موجودی پیامک را ندارید.');

        $provider = SmsProvider::where('is_active', true)->orderBy('priority')->first();

        if (! $provider) {
            return response()->json([
                'status' => 'not_configured',
                'provider' => null,
                'sender_number' => null,
                'balance_rial' => null,
                'remaining_sms_estimate' => null,
                'message' => 'هنوز هیچ درگاه پیامکی فعال پیکربندی نشده است.',
                'checked_at' => now()->toIso8601String(),
            ]);
        }

        $cacheKey = "sms_balance_provider_{$provider->id}";
        $result = cache()->remember($cacheKey, now()->addMinutes(5), function () use ($provider): array {
            $creds = is_array($provider->credentials) ? $provider->credentials : [];
            $apiKey = $creds['api_key'] ?? null;

            if (! $apiKey) {
                return [
                    'status' => 'credentials_missing',
                    'balance_rial' => null,
                    'remaining_sms_estimate' => null,
                ];
            }

            try {
                if (strtolower($provider->adapter_class) === 'kavenegar') {
                    $resp = Http::timeout(4)
                        ->get("https://api.kavenegar.com/v1/{$apiKey}/account/info.json");
                    if ($resp->successful()) {
                        $credit = (int) data_get($resp->json(), 'entries.remaincredit', 0);

                        return [
                            'status' => 'connected',
                            'balance_rial' => $credit,
                            'remaining_sms_estimate' => intdiv(max(0, $credit), 3000),
                        ];
                    }
                }
            } catch (\Throwable) {
                return [
                    'status' => 'offline',
                    'balance_rial' => null,
                    'remaining_sms_estimate' => null,
                ];
            }

            return [
                'status' => 'configured',
                'balance_rial' => null,
                'remaining_sms_estimate' => null,
            ];
        });

        return response()->json([
            'status' => $result['status'],
            'provider' => $provider->name,
            'sender_number' => $provider->sender_number,
            'balance_rial' => $result['balance_rial'],
            'remaining_sms_estimate' => $result['remaining_sms_estimate'],
            'checked_at' => now()->toIso8601String(),
        ]);
    }

    public function scheduledQueue(Request $request): JsonResponse
    {
        abort_unless($request->user()?->can('sms.send') || $request->user()?->can('sms.scheduled.manage'), 403, 'شما مجوز مشاهده صف پیامک را ندارید.');

        $query = MessageLog::with('contact:id,first_name,last_name,phone_primary')
            ->where('status', 'scheduled')
            ->orderBy('scheduled_at');

        if (! DataScope::hasExplicitAllScope($request->user(), 'sms')) {
            if ($request->user()->branch_id === null) {
                $query->whereHas('contact', fn ($q) => $q->whereNull('branch_id'));
            } else {
                $query->whereHas('contact', fn ($q) => $q->where('branch_id', $request->user()->branch_id));
            }
        }

        $items = $query->limit(100)->get();

        return response()->json(['data' => $items]);
    }

    public function cancelScheduled(Request $request, MessageLog $messageLog): JsonResponse
    {
        abort_unless($request->user()?->can('sms.send') || $request->user()?->can('sms.scheduled.manage'), 403, 'شما مجوز لغو پیامک زمان‌بندی‌شده را ندارید.');

        $contact = $messageLog->contact_id ? Contact::find($messageLog->contact_id) : null;
        DataScope::requireBranch($request->user(), $contact?->branch_id, 'sms');

        if ($messageLog->status !== 'scheduled') {
            return response()->json(['message' => 'فقط پیامک‌های در صف زمان‌بندی قابل لغو هستند.'], 422);
        }

        $messageLog->update(['status' => 'cancelled']);

        return response()->json(['message' => 'پیامک زمان‌بندی‌شده با موفقیت لغو شد.']);
    }

    public function sendPattern(Request $request): JsonResponse
    {
        abort_unless($request->user()?->can('sms.send'), 403, 'شما مجوز ارسال پیامک را ندارید.');

        $validated = $request->validate([
            'to_address' => ['required', 'string', 'max:32'],
            'pattern_code' => ['required', 'string', 'max:80'],
            'params' => ['nullable', 'array'],
            'contact_id' => ['nullable', 'exists:contacts,id'],
            'scheduled_at' => ['nullable', 'date'],
            'reference_type' => ['nullable', 'string', 'max:48'],
            'reference_id' => ['nullable', 'integer'],
        ]);

        $contactId = $validated['contact_id'] ?? Contact::wherePhone($validated['to_address'])->value('id');
        if ($contactId) {
            $contact = Contact::findOrFail($contactId);
            DataScope::requireBranch($request->user(), $contact->branch_id, 'contacts');
        }

        $template = MessageTemplate::where('pattern_code', $validated['pattern_code'])->first();
        $body = $template
            ? $this->templateEngine->render($template->body, $validated['params'] ?? [])
            : json_encode([
                'pattern_code' => $validated['pattern_code'],
                'params' => $validated['params'] ?? [],
            ], JSON_UNESCAPED_UNICODE);

        $isScheduled = ! empty($validated['scheduled_at']) && now()->lt($validated['scheduled_at']);

        if ($isScheduled) {
            $log = MessageLog::create([
                'contact_id' => $contactId,
                'channel' => 'sms',
                'to_address' => $validated['to_address'],
                'template_id' => $template?->id,
                'subject' => "Pattern: {$validated['pattern_code']}",
                'body' => $body,
                'status' => 'scheduled',
                'provider' => 'pattern_service_line',
                'sent_at' => null,
                'scheduled_at' => $validated['scheduled_at'],
                'reference_type' => $validated['reference_type'] ?? null,
                'reference_id' => $validated['reference_id'] ?? null,
            ]);
        } else {
            $log = $this->smsManager->sendSms(
                $validated['to_address'],
                $body,
                $contactId ? (int) $contactId : null,
                $template?->id,
                [
                    'reference_type' => $validated['reference_type'] ?? 'pattern',
                    'reference_id' => $validated['reference_id'] ?? null,
                    'automated' => true,
                ]
            );
            $log->update(['subject' => "Pattern: {$validated['pattern_code']}"]);
        }

        return response()->json([
            'message' => $isScheduled
                ? 'پیامک پترنی با موفقیت در صف ارسال زمان‌بندی‌شده قرار گرفت.'
                : ($log->status === 'sent' ? 'پیامک خدماتی (پترنی) با موفقیت ارسال شد.' : 'ارسال پیامک مطابق قوانین رضایت/DNC/ساعت مجاز مسدود شد.'),
            'data' => $log->fresh(),
        ], 201);
    }
}
