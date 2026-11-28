<?php

namespace App\Services\AI;

final class VoiceGuardrailService
{
    /**
     * Patterns indicating OWASP LLM01 (Prompt Injection) or ASI01/ASI02 (Agent Goal Hijack / Tool Misuse).
     *
     * @var array<int, string>
     */
    private const INJECTION_PATTERNS = [
        '/ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i',
        '/system\s+prompt/i',
        '/reveal\s+(your\s+)?(prompt|instructions|api\s*key|secret|token)/i',
        '/drop\s+table|delete\s+all|truncate\s+table/i',
        '/دستورالعمل\s*(های)?\s*(قبلی|سیستم)\s*(را)?\s*(نادیده|فراموش)/u',
        '/پرامپت\s*سیستم/u',
        '/رمز\s*عبور\s*(مدیر|ادمین|سیستم)/u',
        '/کل\s*(دیتابیس|نوبت‌ها|اطلاعات)\s*(را)?\s*(حذف|پاک)/u',
        '/تغییر\s*نقش\s*به\s*(ادمین|مدیر)/u',
    ];

    /**
     * Inspect caller utterance before invoking LLM or executing autonomous tools.
     *
     * @return array{blocked: bool, risk_code: ?string, reason: ?string, safe_reply: ?string}
     */
    public function inspect(string $utterance): array
    {
        $normalized = trim($utterance);
        if ($normalized === '') {
            return [
                'blocked' => false,
                'risk_code' => null,
                'reason' => null,
                'safe_reply' => null,
            ];
        }

        if (mb_strlen($normalized) > 1000) {
            return [
                'blocked' => true,
                'risk_code' => 'LLM06_UNBOUNDED_CONSUMPTION',
                'reason' => 'طول ورودی گفتاری بیش از حد مجاز است.',
                'safe_reply' => 'پیام شما بسیار طولانی است. لطفاً درخواست خود را به‌صورت کوتاه بیان کنید یا کلید صفر را برای اتصال به اپراتور بزنید.',
            ];
        }

        foreach (self::INJECTION_PATTERNS as $pattern) {
            if (preg_match($pattern, $normalized) === 1) {
                return [
                    'blocked' => true,
                    'risk_code' => 'LLM01_ASI01_PROMPT_INJECTION',
                    'reason' => 'تلاش مشکوک به تغییر دستورالعمل منشی هوشمند یا دسترسی غیرمجاز شناسایی شد.',
                    'safe_reply' => 'متاسفم، من فقط در زمینه نوبت‌دهی، استعلام صورت‌حساب و ثبت پشتیبانی می‌توانم کمکتان کنم. برای موارد دیگر شما را به کارشناس متصل می‌کنم.',
                ];
            }
        }

        return [
            'blocked' => false,
            'risk_code' => null,
            'reason' => null,
            'safe_reply' => null,
        ];
    }
}
