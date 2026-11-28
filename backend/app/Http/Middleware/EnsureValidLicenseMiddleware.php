<?php

namespace App\Http\Middleware;

use App\Services\Licensing\LicenseVerifierService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class EnsureValidLicenseMiddleware
{
    public function __construct(
        private readonly LicenseVerifierService $verifier
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        if (! config('voicereach.license.enforce', false)) {
            return $next($request);
        }

        $publicKey = (string) config('voicereach.license.public_key', '');
        $licenseKey = (string) config('voicereach.license.key', '');
        $domain = config('voicereach.license.domain') ?: $request->getHost();

        $check = $this->verifier->verify($licenseKey, $publicKey, is_string($domain) ? $domain : null);

        if (! $check['valid']) {
            return response()->json([
                'status' => 'error',
                'code' => 'LICENSE_INVALID',
                'message' => $check['reason'] ?? 'لایسنس تجاری سامانه معتبر نیست.',
            ], 402);
        }

        return $next($request);
    }
}
