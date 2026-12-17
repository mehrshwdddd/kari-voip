<?php

use App\Enums\CampaignStatusEnum;
use App\Models\Campaign;
use App\Models\MessageLog;
use App\Services\Appointments\ReminderScheduler;
use App\Services\Campaign\CampaignEngine;
use App\Services\Messaging\SmsManager;
use App\Services\Scheduler\SchedulerSettingsService;
use App\Services\Workflows\StatefulWorkflowEngineService;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Phase 0: dispatch due appointment SMS reminders (24h / 1h)
Schedule::call(function (): void {
    app(ReminderScheduler::class)->dispatchDueReminders();
})->everyMinute()
    ->name('appointment-reminders')
    ->when(fn (): bool => app(SchedulerSettingsService::class)->shouldRun('appointment_reminders'))
    ->withoutOverlapping();

// Phase 0: send scheduled pattern SMS whose time has arrived
Schedule::call(function (): void {
    $smsManager = app(SmsManager::class);

    MessageLog::query()
        ->where('status', 'scheduled')
        ->whereNotNull('scheduled_at')
        ->where('scheduled_at', '<=', now())
        ->orderBy('scheduled_at')
        ->limit(50)
        ->get()
        ->each(function (MessageLog $log) use ($smsManager): void {
            try {
                $smsManager->sendScheduledLog($log);
            } catch (Throwable $e) {
                Log::warning('Scheduled SMS dispatch failed', [
                    'message_log_id' => $log->id,
                    'error' => $e->getMessage(),
                ]);
            }
        });
})->everyMinute()
    ->name('scheduled-sms')
    ->when(fn (): bool => app(SchedulerSettingsService::class)->shouldRun('scheduled_sms'))
    ->withoutOverlapping();

// Phase 0: start scheduled campaigns and dispatch retries for running campaigns
Schedule::call(function (): void {
    $engine = app(CampaignEngine::class);

    Campaign::query()
        ->where(function ($query): void {
            $query->where('status', CampaignStatusEnum::RUNNING->value)
                ->orWhere(function ($scheduled): void {
                    $scheduled->where('status', CampaignStatusEnum::SCHEDULED->value)
                        ->whereNotNull('scheduled_start_at')
                        ->where('scheduled_start_at', '<=', now());
                });
        })
        ->where(function ($query): void {
            $query->whereNull('scheduled_end_at')
                ->orWhere('scheduled_end_at', '>=', now());
        })
        ->orderBy('id')
        ->limit(20)
        ->get()
        ->each(function (Campaign $campaign) use ($engine): void {
            try {
                $engine->dispatchBatch($campaign);
            } catch (Throwable $e) {
                Log::warning('Campaign dispatch failed', [
                    'campaign_id' => $campaign->id,
                    'error' => $e->getMessage(),
                ]);
            }
        });
})->everyMinute()
    ->name('campaign-dispatch')
    ->when(fn (): bool => app(SchedulerSettingsService::class)->shouldRun('campaign_dispatch'))
    ->withoutOverlapping();

// Phase 3: mark overdue invoices and send staged dunning SMS reminders
Schedule::command('voicereachos:process-overdue-invoices')
    ->dailyAt('09:00')
    ->name('overdue-invoice-dunning')
    ->withoutOverlapping();

// Phase 3: send NPS survey SMS for recently completed visits
Schedule::command('voicereachos:send-nps-surveys')
    ->hourly()
    ->name('nps-surveys')
    ->withoutOverlapping();

// Phase 3: weekly patient retention recall campaign
Schedule::command('voicereachos:retention-recall --days=90')
    ->weeklyOn(6, '10:00')
    ->name('patient-retention-recall')
    ->withoutOverlapping();

// Phase 2: nightly full backup (database + recordings) with retention
Schedule::command('voicereachos:backup --retention-days=30')
    ->dailyAt('02:00')
    ->name('daily-backup')
    ->withoutOverlapping();

// Phase 0: resume stateful workflows paused on DELAY nodes
Schedule::call(function (): void {
    app(StatefulWorkflowEngineService::class)->resumeDueDelays();
})->everyMinute()
    ->name('workflow-delays')
    ->when(fn (): bool => app(SchedulerSettingsService::class)->shouldRun('workflow_delays'))
    ->withoutOverlapping();
