<?php

namespace App\Services\Billing;

use App\Models\Contact;
use App\Models\CreditNote;
use App\Models\Invoice;
use App\Services\Accounting\LedgerService;
use App\Services\WebhookDispatcherService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Issue credit notes / refunds against the paid amount of an invoice.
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

        return DB::transaction(function () use ($invoice, $data, $userId, $amountMinor, $refundMethod): CreditNote {
            $lockedInvoice = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();
            $contact = Contact::whereKey($lockedInvoice->contact_id)->lockForUpdate()->firstOrFail();

            $paidMinor = Money::toMinor($lockedInvoice->paid_amount);
            $alreadyRefundedMinor = 0;
            foreach (CreditNote::where('invoice_id', $lockedInvoice->id)->where('status', 'active')->get() as $existingNote) {
                $alreadyRefundedMinor += Money::toMinor($existingNote->amount);
            }

            $refundableMinor = max(0, $paidMinor - $alreadyRefundedMinor);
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

            app(LedgerService::class)->postCreditNote($creditNote, $lockedInvoice, $userId);

            app(WebhookDispatcherService::class)->dispatchAsync('invoice.refunded', [
                'credit_note_id' => $creditNote->id,
                'invoice_id' => $lockedInvoice->id,
                'contact_id' => $contact->id,
                'amount' => (float) $creditNote->amount,
                'refund_method' => $refundMethod,
            ]);

            return $creditNote->load(['invoice:id,invoice_number,total_amount,paid_amount,remaining_amount', 'contact:id,first_name,last_name,phone_primary,credit_balance', 'creator:id,name']);
        });
    }
}
