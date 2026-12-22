<?php

namespace App\Services\Messaging;

use App\Models\Contact;
use App\Services\Campaign\DNCChecker;
use Carbon\CarbonInterface;

final class SmsComplianceGuard
{
    public function __construct(
        private readonly DNCChecker $dncChecker
    ) {}

    /**
     * Automated SMS may be sent only when the contact has consent, the number
     * is not on the DNC list, and the current local time is within allowed hours.
     */
    public function canSend(?Contact $contact, ?string $phone, ?CarbonInterface $now = null): bool
    {
        if (! $contact || ! $contact->sms_consent) {
            return false;
        }

        if (! $phone || $this->dncChecker->isBlocked($phone)) {
            return false;
        }

        return $this->isWithinAllowedHours($now);
    }

    /**
     * DNC check applies to every outbound SMS, manual or automated.
     */
    public function isDncBlocked(?string $phone): bool
    {
        return ! $phone || $this->dncChecker->isBlocked($phone);
    }

    public function isWithinAllowedHours(?CarbonInterface $now = null): bool
    {
        $timezone = (string) config('voicereach.default_timezone', 'Asia/Tehran');
        $checkTime = ($now ? $now->copy() : now())->setTimezone($timezone);

        $start = (string) config('voicereach.module_defaults.messaging.allowed_hours_start', '09:00');
        $end = (string) config('voicereach.module_defaults.messaging.allowed_hours_end', '20:00');
        $current = $checkTime->format('H:i');

        if ($start <= $end) {
            return $current >= $start && $current <= $end;
        }

        return $current >= $start || $current <= $end;
    }
}
