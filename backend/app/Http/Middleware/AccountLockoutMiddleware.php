<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

/**
 * Account Lockout with exponential backoff after repeated failed authentication.
 *
 * Thresholds:
 *   5  failures  →  15-minute lockout
 *   10 failures  →  60-minute lockout
 *   20 failures  →  24-hour lockout
 *   50 failures  →  permanent (requires admin/owner action)
 *
 * Counter resets after 2 hours of clean activity.
 */
final class AccountLockoutMiddleware
{
    /** @var array<int, int|null> attempt => lockout minutes (null = permanent) */
    private const THRESHOLDS = [
        5 => 15,
        10 => 60,
        20 => 1440,
        50 => null,
    ];

    private const MAX_ATTEMPTS = 50;

    public function handle(Request $request, Closure $next): Response
    {
        $identifier = (string) ($request->input('email') ?? $request->input('phone') ?? '');

        if ($identifier !== '') {
            $this->enforceLockout($identifier, $request->ip());
        }

        return $next($request);
    }

    public static function recordFailure(string $identifier, string $ip): void
    {
        $attemptsKey = self::attemptsKey($identifier, $ip);
        $lockoutKey = self::lockoutKey($identifier, $ip);

        $failedCount = (int) Cache::get($attemptsKey, 0) + 1;
        Cache::put($attemptsKey, $failedCount, now()->addHours(2));

        foreach (self::THRESHOLDS as $threshold => $lockMinutes) {
            if ($failedCount === $threshold) {
                if ($lockMinutes === null) {
                    // Permanent lockout
                    Cache::put($lockoutKey, true, now()->addYears(100));
                } else {
                    Cache::put($lockoutKey, true, now()->addMinutes($lockMinutes));
                }
                break;
            }
        }
    }

    public static function clear(string $identifier, string $ip): void
    {
        Cache::forget(self::attemptsKey($identifier, $ip));
        Cache::forget(self::lockoutKey($identifier, $ip));
    }

    private function enforceLockout(string $identifier, string $ip): void
    {
        $lockoutKey = self::lockoutKey($identifier, $ip);

        if (! Cache::has($lockoutKey)) {
            return;
        }

        $attemptsKey = self::attemptsKey($identifier, $ip);
        $failedCount = (int) Cache::get($attemptsKey, 0);

        if ($failedCount >= self::MAX_ATTEMPTS) {
            throw new HttpResponseException(
                response()->json([
                    'success' => false,
                    'code' => 'ACCOUNT_LOCKED_PERMANENT',
                    'message' => 'حساب کاربری به دلیل ورودهای ناموفق زیاد به طور دائم قفل شده است. لطفاً با مدیر سیستم تماس بگیرید.',
                ], 423),
            );
        }

        $remainingMinutes = Cache::get($lockoutKey);
        if ($remainingMinutes instanceof \DateTimeInterface) {
            $remaining = now()->diffInMinutes($remainingMinutes);
        } else {
            $remaining = 15; // fallback
        }

        if ($remaining > 0) {
            throw new HttpResponseException(
                response()->json([
                    'success' => false,
                    'code' => 'ACCOUNT_LOCKED',
                    'message' => "حساب کاربری به دلیل ورودهای ناموفق زیاد موقتاً قفل شده است. لطفاً {$remaining} دقیقه دیگر تلاش کنید.",
                ], 423),
            );
        }

        Cache::forget($lockoutKey);
        Cache::forget($attemptsKey);
    }

    private static function attemptsKey(string $identifier, string $ip): string
    {
        return 'voicereach:lockout:attempts:'.md5($identifier.'|'.$ip);
    }

    private static function lockoutKey(string $identifier, string $ip): string
    {
        return 'voicereach:lockout:flag:'.md5($identifier.'|'.$ip);
    }
}
