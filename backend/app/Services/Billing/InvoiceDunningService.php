<?php

namespace App\Services\Billing;

use App\Models\Contact;
use App\Models\Invoice;
use App\Services\Messaging\SmsComplianceGuard;
use App\Services\Messaging\SmsManager;
use App\Services\WebhookDispatcherService;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;

final class InvoiceDunningService
{
    public function __construct(
        private readonly SmsManager $smsManager,
        private readonly WebhookDispatcherService $webhooks,
        private readonly SmsComplianceGuard $compliance
    ) {}

    /**
     * Mark past-due invoices as overdue and send staged SMS reminders.
     *
     * @return array{marked_overdue: int, reminders_sent: int}
     */
    public function process(): array
    {
        $markedOverdue = 0;
        $remindersSent = 0;
        $thresholds = [1 => 1, 3 => 2, 7 => 3, 14 => 4];

        Invoice::query()
            ->with('contact:id,first_name,last_name,phone_primary,sms_consent')
            ->where('is_proforma', false)
            ->whereIn('status', ['sent', 'partial', 'overdue'])
            ->whereNotNull('due_date')
            ->whereDate('due_date', '<', now()->toDateString())
            ->where('remaining_amount', '>', 0)
            ->orderBy('id')
            ->limit(500)
            ->get()
            ->each(function (Invoice $invoice) use (&$markedOverdue, &$remindersSent, $thresholds): void {
                $dueDate = Carbon::parse($invoice->due_date)->startOfDay();
                $daysOverdue = (int) max(1, $dueDate->diffInDays(now()->startOfDay(), false));

                if ($invoice->status !== 'overdue') {
                    $invoice->update(['status' => 'overdue']);
                    $markedOverdue++;
                    $this->webhooks->dispatchAsync('invoice.overdue', [
                        'invoice_id' => $invoice->id,
                        'invoice_number' => $invoice->invoice_number,
                        'contact_id' => $invoice->contact_id,
                        'remaining_amount' => (float) $invoice->remaining_amount,
                        'days_overdue' => $daysOverdue,
                    ]);
                }

                $targetLevel = 0;
                foreach ($thresholds as $days => $level) {
                    if ($daysOverdue >= $days) {
                        $targetLevel = $level;
                    }
                }

                if ($targetLevel === 0 || $invoice->dunning_level >= $targetLevel) {
                    return;
                }

                if ($invoice->last_dunning_at && Carbon::parse($invoice->last_dunning_at)->isToday()) {
                    return;
                }

                $contact = $invoice->contact;
                $phone = $contact instanceof Contact ? $contact->phone_primary : null;
                if (! $contact instanceof Contact || ! $phone || ! $this->compliance->canSend($contact, $phone)) {
                    return;
                }

                $message = sprintf(
                    'فاکتور %s با مانده %s ریال، %d روز از سررسید گذشته است. لطفاً هرچه سریع‌تر تسویه کنید.',
                    $invoice->invoice_number,
                    number_format((float) $invoice->remaining_amount),
                    $daysOverdue
                );

                try {
                    $this->smsManager->sendSms($phone, $message, $invoice->contact_id, null, [
                        'reference_type' => 'invoice_dunning',
                        'reference_id' => $invoice->id,
                    ]);

                    $invoice->update([
                        'dunning_level' => $targetLevel,
                        'last_dunning_at' => now(),
                    ]);
                    $remindersSent++;
                } catch (\Throwable $e) {
                    Log::warning('Invoice dunning SMS failed', [
                        'invoice_id' => $invoice->id,
                        'error' => $e->getMessage(),
                    ]);
                }
            });

        return [
            'marked_overdue' => $markedOverdue,
            'reminders_sent' => $remindersSent,
        ];
    }
}
