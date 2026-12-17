<?php

namespace App\Console\Commands;

use App\Services\Growth\PatientEngagementService;
use Illuminate\Console\Command;

final class SendNpsSurveysCommand extends Command
{
    protected $signature = 'voicereachos:send-nps-surveys';

    protected $description = 'Send SMS NPS surveys for recently completed appointments';

    public function handle(PatientEngagementService $service): int
    {
        $result = $service->sendNpsSurveys();
        $this->info("NPS surveys sent: {$result['surveys_sent']}");

        return self::SUCCESS;
    }
}
