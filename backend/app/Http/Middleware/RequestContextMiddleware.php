<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Context;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

final class RequestContextMiddleware
{
    /**
     * Propagate a correlation ID across requests, logs, queued jobs, and outgoing webhooks via Laravel 13 Context.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $incomingId = trim((string) $request->header('X-Correlation-Id', ''));
        $correlationId = ($incomingId !== '' && strlen($incomingId) <= 64)
            ? $incomingId
            : (string) Str::uuid();

        Context::add('correlation_id', $correlationId);
        Context::add('client_ip', (string) $request->ip());

        if ($request->user()) {
            Context::add('actor_id', $request->user()->id);
        }

        /** @var Response $response */
        $response = $next($request);
        $response->headers->set('X-Correlation-Id', $correlationId);

        return $response;
    }
}
