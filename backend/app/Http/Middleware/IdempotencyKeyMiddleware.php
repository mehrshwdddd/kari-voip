<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

/**
 * Honors the `Idempotency-Key` header on state-mutating POST endpoints (invoices, payments, appointments)
 * so network retries never create duplicate financial or booking records.
 */
final class IdempotencyKeyMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->isMethod('POST')) {
            return $next($request);
        }

        $key = trim((string) $request->header('Idempotency-Key', ''));
        if ($key === '') {
            return $next($request);
        }

        $userId = $request->user()?->id ?? 'guest';
        $cacheKey = sprintf('voicereach:idempotency:%s:%s:%s', $userId, $request->path(), sha1($key));

        $cached = Cache::get($cacheKey);
        if (is_array($cached) && isset($cached['status'], $cached['body'])) {
            return response()->json($cached['body'], (int) $cached['status'], [
                'X-Idempotency-Replayed' => 'true',
            ]);
        }

        $response = $next($request);

        if ($response instanceof JsonResponse && $response->getStatusCode() >= 200 && $response->getStatusCode() < 300) {
            $ttl = (int) config('voicereach.security.idempotency_ttl_seconds', 86400);
            Cache::put($cacheKey, [
                'status' => $response->getStatusCode(),
                'body' => $response->getData(true),
            ], $ttl);
        }

        return $response;
    }
}
