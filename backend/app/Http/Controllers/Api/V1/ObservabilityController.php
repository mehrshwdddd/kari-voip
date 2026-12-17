<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Campaign;
use App\Models\Invoice;
use App\Models\MessageLog;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

final class ObservabilityController extends Controller
{
    /**
     * Operational metrics for dashboards and alerting (owner/developer only).
     */
    public function metrics(): JsonResponse
    {
        $since = now()->subDay();

        $pendingJobs = 0;
        $failedJobs = 0;
        $failedJobsLastDay = 0;

        try {
            $pendingJobs = DB::table('jobs')->count();
            $failedJobs = DB::table('failed_jobs')->count();
            $failedJobsLastDay = DB::table('failed_jobs')
                ->where('failed_at', '>=', $since)
                ->count();
        } catch (\Throwable) {
            // Queue tables may not exist before the first migration.
        }

        $paymentsToday = Payment::where('status', 'completed')
            ->whereDate('paid_at', now()->toDateString())
            ->selectRaw('COUNT(*) as count, COALESCE(SUM(amount), 0) as total')
            ->first();

        $backupDir = storage_path('app/backups');
        $latestBackup = null;
        if (File::isDirectory($backupDir)) {
            $files = File::glob($backupDir.'/*.zip');
            rsort($files);
            if ($files !== []) {
                $latest = $files[0];
                $latestBackup = [
                    'file' => basename($latest),
                    'size_bytes' => filesize($latest) ?: 0,
                    'created_at' => date(DATE_ATOM, filemtime($latest) ?: time()),
                ];
            }
        }

        return response()->json([
            'generated_at' => now()->toIso8601String(),
            'queue' => [
                'connection' => config('queue.default'),
                'pending' => $pendingJobs,
                'failed_total' => $failedJobs,
                'failed_last_24h' => $failedJobsLastDay,
            ],
            'realtime' => [
                'broadcaster' => config('broadcasting.default'),
                'reverb_configured' => ! empty(config('broadcasting.connections.reverb.key')),
            ],
            'operations' => [
                'appointments_today' => Appointment::whereDate('starts_at', now()->toDateString())
                    ->whereNotIn('status', ['cancelled', 'no_show'])
                    ->count(),
                'invoices_today' => Invoice::whereDate('created_at', now()->toDateString())->count(),
                'payments_today_count' => (int) ($paymentsToday->count ?? 0),
                'payments_today_total' => (float) ($paymentsToday->total ?? 0),
                'active_campaigns' => Campaign::whereIn('status', ['running', 'scheduled'])->count(),
                'sms_failed_last_24h' => MessageLog::where('status', 'failed')
                    ->where('created_at', '>=', $since)
                    ->count(),
            ],
            'backup' => [
                'latest' => $latestBackup,
            ],
        ]);
    }
}
