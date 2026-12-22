<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

final class HealthController extends Controller
{
    public function show(): JsonResponse
    {
        $checks = [
            'database' => $this->check(fn () => DB::select('select 1')),
            'cache' => $this->check(function (): bool {
                Cache::put('voicereach:health:ping', 'pong', 10);

                return Cache::get('voicereach:health:ping') === 'pong';
            }),
            'storage' => is_writable(storage_path()),
            'storage_disk' => $this->check(function (): bool {
                Storage::disk('local')->put('health/ping.txt', 'ok');

                return Storage::disk('local')->get('health/ping.txt') === 'ok';
            }),
        ];

        $healthy = ! in_array(false, $checks, true);

        return response()->json([
            'status' => $healthy ? 'ok' : 'degraded',
            'checks' => $checks,
            'queue_connection' => config('queue.default'),
            'timestamp' => now()->toIso8601String(),
        ], $healthy ? 200 : 503);
    }

    private function check(callable $callback): bool
    {
        try {
            $result = $callback();

            return $result !== false;
        } catch (\Throwable) {
            return false;
        }
    }
}
