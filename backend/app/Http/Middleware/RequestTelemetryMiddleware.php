<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Context;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

final class RequestTelemetryMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $startedAt = hrtime(true);

        /** @var Response $response */
        $response = $next($request);

        $durationMs = round((hrtime(true) - $startedAt) / 1_000_000, 2);

        try {
            Log::channel('structured')->info('http_request', [
                'correlation_id' => Context::get('correlation_id'),
                'method' => $request->method(),
                'path' => '/'.ltrim($request->path(), '/'),
                'status' => $response->getStatusCode(),
                'duration_ms' => $durationMs,
                'user_id' => $request->user()?->id,
                'ip' => $request->ip(),
            ]);
        } catch (Throwable) {
            // Telemetry failures must never break the API response.
        }

        return $response;
    }
}
