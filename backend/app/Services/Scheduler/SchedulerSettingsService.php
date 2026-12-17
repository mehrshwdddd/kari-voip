<?php

namespace App\Services\Scheduler;

use App\Services\ModuleSettingsManager;
use Illuminate\Support\Facades\Cache;

final class SchedulerSettingsService
{
    public function __construct(
        private readonly ModuleSettingsManager $settings
    ) {}

    /**
     * List all configurable scheduler task keys.
     *
     * @return array<int, string>
     */
    public function taskKeys(): array
    {
        return [
            'appointment_reminders',
            'scheduled_sms',
            'campaign_dispatch',
            'workflow_delays',
        ];
    }

    public function isEnabled(string $task, ?int $branchId = null): bool
    {
        return (bool) $this->settings->value('scheduler', "{$task}_enabled", true, $branchId);
    }

    public function intervalMinutes(string $task, ?int $branchId = null): int
    {
        $minutes = (int) $this->settings->value('scheduler', "{$task}_interval", 1, $branchId);

        return max(1, min(1440, $minutes));
    }

    /**
     * Decide if a task may run now: must be enabled and its interval must have elapsed.
     */
    public function shouldRun(string $task, ?int $branchId = null): bool
    {
        if (! $this->isEnabled($task, $branchId)) {
            return false;
        }

        $interval = $this->intervalMinutes($task, $branchId);
        if ($interval <= 1) {
            return true;
        }

        return Cache::add(
            sprintf('voicereach:scheduler:last_run:%s', $task),
            now()->timestamp,
            $interval * 60
        );
    }
}
