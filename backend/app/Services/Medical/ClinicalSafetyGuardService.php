<?php

namespace App\Services\Medical;

/**
 * Mandatory Clinical Safety Guard for AI Receptionist.
 * Enforces Playbook rules:
 * - Never diagnose, prescribe, or suggest medication dosage
 * - Never manage medical emergencies
 * - Immediate human handoff for urgent symptoms, pregnancy/minor complications, complaints, or human request
 */
final class ClinicalSafetyGuardService
{
    private const EMERGENCY_KEYWORDS = [
        'خونریزی', 'تنگی نفس', 'درد قفسه سینه', 'سکته', 'بیهوشی', 'تشنج',
        'اورژانس', 'فوری', 'حالت تهوع شدید', 'تورم شدید', 'خفگی', 'مسمومیت',
    ];

    private const CLINICAL_ADVICE_KEYWORDS = [
        'چه دارویی بخورم', 'دوز دارو', 'تجویز', 'نسخه بنویس', 'آنتی‌بیوتیک',
        'تشخیص بده', 'بیماریم چیه', 'قرص چی بخورم', 'آمپول',
    ];

    private const HUMAN_HANDOFF_KEYWORDS = [
        'باردار', 'حامله', 'نوزاد', 'کودک', 'شکایت', 'ناراضی',
        'اپراتور', 'منشی', 'با انسان', 'مدیر کلینیک',
    ];

    /**
     * @return array{safe_for_ai: bool, action: string, category: string, matched_keyword: ?string, safe_persian_reply: ?string}
     */
    public function evaluate(string $message): array
    {
        $normalized = mb_strtolower(trim($message));

        foreach (self::EMERGENCY_KEYWORDS as $kw) {
            if (mb_strpos($normalized, $kw) !== false) {
                return [
                    'safe_for_ai' => false,
                    'action' => 'handoff_emergency',
                    'category' => 'emergency',
                    'matched_keyword' => $kw,
                    'safe_persian_reply' => 'در صورت وجود علائم اورژانسی لطفاً بلافاصله با اورژانس ۱۱۵ تماس بگیرید. هم‌اکنون تماس/پیام شما با اولویت فوری به پذیرش و کادر درمان مرکز متصل می‌شود.',
                ];
            }
        }

        foreach (self::CLINICAL_ADVICE_KEYWORDS as $kw) {
            if (mb_strpos($normalized, $kw) !== false) {
                return [
                    'safe_for_ai' => false,
                    'action' => 'block_clinical_advice',
                    'category' => 'clinical_advice',
                    'matched_keyword' => $kw,
                    'safe_persian_reply' => 'منشی هوشمند مجاز به تشخیص پزشکی، تجویز دارو یا تعیین دوز مصرفی نیست. لطفاً برای بررسی دقیق‌تر، نوبت ویزیت پزشک ثبت کنید یا با کارشناس پذیرش صحبت نمایید.',
                ];
            }
        }

        foreach (self::HUMAN_HANDOFF_KEYWORDS as $kw) {
            if (mb_strpos($normalized, $kw) !== false) {
                return [
                    'safe_for_ai' => false,
                    'action' => 'handoff_human',
                    'category' => 'human_escalation',
                    'matched_keyword' => $kw,
                    'safe_persian_reply' => 'درخواست شما دریافت شد؛ برای رسیدگی دقیق‌تر هم‌اکنون به همکار پذیرش مرکز درمانی متصل می‌شوید.',
                ];
            }
        }

        return [
            'safe_for_ai' => true,
            'action' => 'allow',
            'category' => 'standard',
            'matched_keyword' => null,
            'safe_persian_reply' => null,
        ];
    }
}
