<?php

namespace App\Services\Billing;

use App\Models\Contact;
use App\Models\CreditNote;
use App\Models\Invoice;
use App\Models\Payment;
use App\Services\Accounting\LedgerService;
use App\Services\WebhookDispatcherService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Issue credit notes / refunds against the settled paid amount of an invoice.
 * Refunds go either to the customer's wallet (credit balance) or as cash.
 */
final class CreditNoteService
{
    public function issue(Invoice $invoice, array $data, ?int $userId = null): CreditNote
    {
        $amountMinor = Money::toMinor($data['amount'] ?? 0);
        if ($amountMinor <= 0) {
            throw ValidationException::withMessages([
                'amount' => ['مبلغ اعتبارنامه باید بزرگ‌تر از صفر باشد.'],
            ]);
        }

        $refundMethod = (string) ($data['refund_method'] ?? 'wallet');
        if (! in_array($refundMethod, ['wallet', 'cash'], true)) {
            throw ValidationException::withMessages([
                'refund_method' => ['روش بازپرداخت باید wallet یا cash باشد.'],
            ]);
        }

        $result = DB::transaction(function () use ($invoice, $data, $userId, $amountMinor, $refundMethod): array {
            // Lock the invoice row first: payments and other credit notes serialize on this lock.
            $lockedInvoice = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();
            $contact = Contact::whereKey($lockedInvoice->contact_id)->lockForUpdate()->firstOrFail();

            $paidMinor = Money::toMinor($lockedInvoice->paid_amount);
            $settledMinor = 0;

            // Only completed payments count as settled. Cheque payments stay unsettled
            // until the cheque itself is marked cleared.
            $completedPayments = Payment::where('invoice_id', $lockedInvoice->id)
                ->where('status', 'completed')
                ->where(function ($query): void {
                    $query->where('method', '!=', 'cheque')
                        ->orWhereHas('cheque', fn ($chequeQuery) => $chequeQuery->where('status', 'cleared'));
                })
                ->lockForUpdate()
                ->get();

            foreach ($completedPayments as $payment) {
                $settledMinor += Money::toMinor($payment->amount);
            }

            if ($paidMinor > $settledMinor) {
                throw ValidationException::withMessages([
                    'amount' => ['مبلغ پرداخت‌شده فاکتور با پرداخت‌های تسویه‌شده همخوانی ندارد.'],
                ]);
            }

            $alreadyRefundedMinor = 0;
            $existingNotes = CreditNote::where('invoice_id', $lockedInvoice->id)
                ->where('status', 'active')
                ->lockForUpdate()
                ->get();
            foreach ($existingNotes as $existingNote) {
                $alreadyRefundedMinor += Money::toMinor($existingNote->amount);
            }

            $refundableMinor = max(0, min($paidMinor, $settledMinor) - $alreadyRefundedMinor);
            if ($refundableMinor <= 0) {
                throw ValidationException::withMessages([
                    'amount' => ['این فاکتور مبلغ پرداخت‌شده قابل بازپرداخت ندارد.'],
                ]);
            }

            if ($amountMinor > $refundableMinor) {
                throw ValidationException::withMessages([
                    'amount' => ['مبلغ اعتبارنامه از مبلغ پرداخت‌شده قابل بازپرداخت بیشتر است.'],
                ]);
            }

            $nextId = ((int) CreditNote::max('id')) + 1;
            $number = 'CN-'.now()->format('Ymd').'-'.str_pad((string) $nextId, 5, '0', STR_PAD_LEFT);

            $creditNote = CreditNote::create([
                'credit_note_number' => $number,
                'invoice_id' => $lockedInvoice->id,
                'contact_id' => $contact->id,
                'amount' => Money::format($amountMinor),
                'reason' => $data['reason'] ?? null,
                'status' => 'active',
                'refund_method' => $refundMethod,
                'refunded_at' => now(),
                'created_by' => $userId,
                'created_at' => now(),
            ]);

            if ($refundMethod === 'wallet') {
                $newBalanceMinor = Money::toMinor($contact->credit_balance) + $amountMinor;
                $contact->update(['credit_balance' => Money::format($newBalanceMinor)]);
            }

            // LedgerService uses the same DB connection; any failure rolls back the
            // credit note and wallet update above with the outer transaction.
            app(LedgerService::class)->postCreditNote($creditNote, $lockedInvoice, $userId);

            return [
                'credit_note' => $creditNote->load([
                    'invoice:id,invoice_number,total_amount,paid_amount,remaining_amount',
                    'contact:id,first_name,last_name,phone_primary,credit_balance',
                    'creator:id,name',
                ]),
                'refunded_contact_id' => $contact->id,
                'refund_method' => $refundMethod,
            ];
        });

        /** @var CreditNote $creditNote */
        $creditNote = $result['credit_note'];
        $refundMethod = (string) $result['refund_method'];

        // Dispatch only after the database transaction commits.
        app(WebhookDispatcherService::class)->dispatchAsync('invoice.refunded', [
            'credit_note_id' => $creditNote->id,
            'invoice_id' => $creditNote->invoice_id,
            'contact_id' => $result['refunded_contact_id'],
            'amount' => (float) $creditNote->amount,
            'refund_method' => $refundMethod,
        ]);

        return $creditNote;
    }
}
