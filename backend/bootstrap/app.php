<?php

use App\Http\Middleware\AccountLockoutMiddleware;
use App\Http\Middleware\AuditActivity;
use App\Http\Middleware\ConcurrentSessionMiddleware;
use App\Http\Middleware\EnsureValidLicenseMiddleware;
use App\Http\Middleware\IdempotencyKeyMiddleware;
use App\Http\Middleware\NormalizePersianInput;
use App\Http\Middleware\RequestContextMiddleware;
use App\Http\Middleware\RequestTelemetryMiddleware;
use App\Http\Middleware\SecurityHeadersMiddleware;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        channels: __DIR__.'/../routes/channels.php',
        health: '/up',
        apiPrefix: 'api/v1',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->validateCsrfTokens(except: [
            'api/*',
        ]);

        $middleware->api(prepend: [
            RequestContextMiddleware::class,
            SecurityHeadersMiddleware::class,
            NormalizePersianInput::class,
        ]);

        $middleware->api(append: [
            EnsureValidLicenseMiddleware::class,
            ConcurrentSessionMiddleware::class,
            RequestTelemetryMiddleware::class,
        ]);

        $middleware->alias([
            'audit' => AuditActivity::class,
            'license' => EnsureValidLicenseMiddleware::class,
            'idempotent' => IdempotencyKeyMiddleware::class,
            'lockout' => AccountLockoutMiddleware::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })
    ->create();
