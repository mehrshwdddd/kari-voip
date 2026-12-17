<?php

namespace App\Http\Middleware;

use App\Models\AuditLog;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class AuditActivity
{
    private const SENSITIVE_KEYS = [
        'password',
        'password_confirmation',
        'current_password',
        'two_factor_secret',
        'two_factor_recovery_codes',
        'token',
        'secret',
        'api_key',
        'bot_token',
        'ari_secret',
        'national_id',
        'card_number',
        'sheba_number',
        'account_number',
        'cvv',
        'pin',
        'authorization',
        'debug_otp',
    ];

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // Only log mutating actions if successful (2xx status codes)
        if (in_array($request->method(), ['POST', 'PUT', 'PATCH', 'DELETE']) && $response->isSuccessful()) {
            try {
                $user = $request->user();
                $cleanInput = $this->redact($request->all());

                AuditLog::create([
                    'user_id' => $user?->id,
                    'event_type' => strtolower($request->method()).':'.$request->path(),
                    'model_type' => null,
                    'model_id' => null,
                    'old_values' => null,
                    'new_values' => ! empty($cleanInput) ? $cleanInput : null,
                    'ip_address' => $request->ip(),
                    'user_agent' => substr((string) $request->userAgent(), 0, 500),
                    'created_at' => now(),
                ]);
            } catch (\Throwable) {
                // Non-blocking: audit log failure should never crash the user request
            }
        }

        return $response;
    }

    /**
     * Recursively replace sensitive field values before writing to the audit log.
     *
     * @param  array<mixed>  $input
     * @return array<mixed>
     */
    private function redact(array $input): array
    {
        $clean = [];

        foreach ($input as $key => $value) {
            if (is_string($key) && in_array(strtolower($key), self::SENSITIVE_KEYS, true)) {
                $clean[$key] = '[REDACTED]';

                continue;
            }

            $clean[$key] = is_array($value) ? $this->redact($value) : $value;
        }

        return $clean;
    }
}
