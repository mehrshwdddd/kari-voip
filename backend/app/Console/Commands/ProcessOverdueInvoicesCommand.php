<?php

namespace App\Console\Commands;

use App\Services\Billing\InvoiceDunningService;
use Illuminate\Console\Command;

final class ProcessOverdueInvoicesCommand extends Command
{
    protected $signature = 'voicereachos:process-overdue-invoices';

    protected $description = 'Mark past-due invoices overdue and send staged SMS reminders';

    public function handle(InvoiceDunningService $service): int
    {
        $result = $service->process();
        $this->info("Overdue marked: {$result['marked_overdue']}, reminders sent: {$result['reminders_sent']}");

        return self::SUCCESS;
    }
}
