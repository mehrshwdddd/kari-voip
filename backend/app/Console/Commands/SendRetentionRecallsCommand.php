<?php

namespace App\Console\Commands;

use App\Services\Growth\PatientEngagementService;
use Illuminate\Console\Command;

final class SendRetentionRecallsCommand extends Command
{
    protected $signature = 'voicereachos:retention-recall {--days=90 : Days since last completed visit} {--limit=50 : Max contacts per run}';

    protected $description = 'Send recall SMS to inactive patients with no upcoming appointment';

    public function handle(PatientEngagementService $service): int
    {
        $result = $service->sendRetentionRecalls(
            (int) $this->option('days'),
            (int) $this->option('limit')
        );
        $this->info("Retention recalls sent: {$result['recalls_sent']}");

        return self::SUCCESS;
    }
}
