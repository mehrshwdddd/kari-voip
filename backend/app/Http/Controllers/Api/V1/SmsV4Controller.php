<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\MessageLog;
use App\Models\MessageTemplate;
use App\Models\SmsProvider;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

final class SmsV4Controller extends Controller
{
    public function balance(): JsonResponse
    {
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

    public function scheduledQueue(): JsonResponse
    {
        $items = MessageLog::with('contact:id,first_name,last_name,phone_primary')
            ->where('status', 'scheduled')
            ->orderBy('scheduled_at')
            ->limit(100)
            ->get();

        return response()->json(['data' => $items]);
    }

    public function cancelScheduled(MessageLog $messageLog): JsonResponse
    {
        if ($messageLog->status !== 'scheduled') {
            return response()->json(['message' => 'فقط پیامک‌های در صف زمان‌بندی قابل لغو هستند.'], 422);
        }

        $messageLog->update(['status' => 'cancelled']);

        return response()->json(['message' => 'پیامک زمان‌بندی‌شده با موفقیت لغو شد.']);
    }

    public function sendPattern(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'to_address' => ['required', 'string', 'max:32'],
            'pattern_code' => ['required', 'string', 'max:80'],
            'params' => ['nullable', 'array'],
            'contact_id' => ['nullable', 'exists:contacts,id'],
            'scheduled_at' => ['nullable', 'date'],
            'reference_type' => ['nullable', 'string', 'max:48'],
            'reference_id' => ['nullable', 'integer'],
        ]);

        $template = MessageTemplate::where('pattern_code', $validated['pattern_code'])->first();
        $isScheduled = ! empty($validated['scheduled_at']) && now()->lt($validated['scheduled_at']);

        $log = MessageLog::create([
            'contact_id' => $validated['contact_id'] ?? null,
            'channel' => 'sms',
            'to_address' => $validated['to_address'],
            'template_id' => $template?->id,
            'subject' => "Pattern: {$validated['pattern_code']}",
            'body' => json_encode([
                'pattern_code' => $validated['pattern_code'],
                'params' => $validated['params'] ?? [],
            ], JSON_UNESCAPED_UNICODE),
            'status' => $isScheduled ? 'scheduled' : 'sent',
            'provider' => 'pattern_service_line',
            'sent_at' => $isScheduled ? null : now(),
            'scheduled_at' => $validated['scheduled_at'] ?? null,
            'reference_type' => $validated['reference_type'] ?? null,
            'reference_id' => $validated['reference_id'] ?? null,
        ]);

        return response()->json([
            'message' => $isScheduled
                ? 'پیامک پترنی با موفقیت در صف ارسال زمان‌بندی‌شده قرار گرفت.'
                : 'پیامک خدماتی (پترنی) با موفقیت ارسال شد.',
            'data' => $log,
        ], 201);
    }
}
