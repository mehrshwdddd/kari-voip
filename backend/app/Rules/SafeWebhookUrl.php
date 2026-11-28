<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

final class SafeWebhookUrl implements ValidationRule
{
    /**
     * Block SSRF targets: non-HTTP(S) schemes, localhost, link-local/metadata, and private IP ranges (OWASP A01:2025).
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || trim($value) === '') {
            $fail('آدرس وب‌هوک نامعتبر است.');

            return;
        }

        $parts = parse_url($value);
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = strtolower((string) ($parts['host'] ?? ''));

        if (! in_array($scheme, ['http', 'https'], true) || $host === '') {
            $fail('آدرس وب‌هوک باید با پروتکل http یا https و دامنه معتبر باشد.');

            return;
        }

        if (self::isBlockedHost($host)) {
            $fail('آدرس‌های شبکه داخلی، localhost و متادیتای ابری به دلیل محافظت ضد-SSRF مجاز نیستند.');

            return;
        }
    }

    public static function isBlockedHost(string $host): bool
    {
        $cleanHost = trim($host, '[]');

        // Block explicit loopback / local / metadata hostnames
        if (
            in_array($cleanHost, ['localhost', 'localhost.localdomain', 'metadata.google.internal', 'metadata'], true)
            || str_ends_with($cleanHost, '.local')
            || str_ends_with($cleanHost, '.internal')
            || str_ends_with($cleanHost, '.localhost')
        ) {
            return true;
        }

        // If host is a literal IPv4 or IPv6 address, verify it is public (non-private, non-reserved)
        if (filter_var($cleanHost, FILTER_VALIDATE_IP) !== false) {
            return filter_var(
                $cleanHost,
                FILTER_VALIDATE_IP,
                FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
            ) === false;
        }

        // Resolve DNS A record if resolvable; block if it resolves to a private/loopback IP
        $resolvedIp = @gethostbyname($cleanHost);
        if ($resolvedIp !== $cleanHost && filter_var($resolvedIp, FILTER_VALIDATE_IP) !== false) {
            return filter_var(
                $resolvedIp,
                FILTER_VALIDATE_IP,
                FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
            ) === false;
        }

        return false;
    }
}
