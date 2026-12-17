<?php

namespace App\Services\Accounting;

use App\Models\Contact;
use App\Models\CreditNote;
use App\Models\Invoice;
use App\Models\JournalEntry;
use App\Models\JournalLine;
use App\Models\LedgerAccount;
use App\Models\Payment;
use App\Services\Billing\Money;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Double-entry general ledger with immutable posted entries, reversing entries
 * and trial balance reporting. All amounts are handled in integer minor units.
 */
final class LedgerService
{
    /** @var array<string, array{name: string, type: string, normal_balance: string}> */
    private const DEFAULT_ACCOUNTS = [
        '1010' => ['name' => 'نقد و بانک', 'type' => 'asset', 'normal_balance' => 'debit'],
        '1100' => ['name' => 'حساب‌های دریافتنی (مشتریان)', 'type' => 'asset', 'normal_balance' => 'debit'],
        '2100' => ['name' => 'بدهی کیف پول مشتریان', 'type' => 'liability', 'normal_balance' => 'credit'],
        '2200' => ['name' => 'مالیات بر ارزش افزوده قابل پرداخت', 'type' => 'liability', 'normal_balance' => 'credit'],
        '4000' => ['name' => 'درآمد خدمات', 'type' => 'revenue', 'normal_balance' => 'credit'],
        '4900' => ['name' => 'تخفیفات فروش', 'type' => 'expense', 'normal_balance' => 'debit'],
        '4910' => ['name' => 'برگشت فروش و اعتبارنامه‌ها', 'type' => 'expense', 'normal_balance' => 'debit'],
    ];

    /**
     * @return array<string, LedgerAccount>
     */
    public function ensureDefaultAccounts(): array
    {
        foreach (self::DEFAULT_ACCOUNTS as $code => $attributes) {
            LedgerAccount::firstOrCreate(['code' => $code], $attributes);
        }

        return LedgerAccount::whereIn('code', array_keys(self::DEFAULT_ACCOUNTS))
            ->orderBy('code')
            ->get()
            ->keyBy('code')
            ->all();
    }

    public function account(string $code): LedgerAccount
    {
        $this->ensureDefaultAccounts();

        $account = LedgerAccount::where('code', $code)->first();
        if (! $account) {
            throw ValidationException::withMessages([
                'account' => ["حساب دفتر کل با کد {$code} یافت نشد."],
            ]);
        }

        return $account;
    }

    /**
     * Post a balanced journal entry.
     *
     * @param  array<int, array<string, mixed>>  $lines
     * @param  array<string, mixed>  $meta
     */
    public function post(string $description, array $lines, array $meta = []): JournalEntry
    {
        $this->ensureDefaultAccounts();

        $normalized = [];
        $totalDebit = 0;
        $totalCredit = 0;

        foreach ($lines as $line) {
            $account = isset($line['account_id'])
                ? LedgerAccount::find((int) $line['account_id'])
                : LedgerAccount::where('code', (string) ($line['code'] ?? ''))->first();

            if (! $account) {
                throw ValidationException::withMessages([
                    'lines' => ['حساب دفتر کل در یکی از ردیف‌ها معتبر نیست.'],
                ]);
            }

            // Line amounts are passed in integer minor units.
            $debit = (int) ($line['debit'] ?? 0);
            $credit = (int) ($line['credit'] ?? 0);

            if ($debit < 0 || $credit < 0 || ($debit > 0 && $credit > 0) || ($debit === 0 && $credit === 0)) {
                throw ValidationException::withMessages([
                    'lines' => ['هر ردیف سند باید فقط بدهکار یا فقط بستانکار و بزرگ‌تر از صفر باشد.'],
                ]);
            }

            $normalized[] = [
                'account_id' => $account->id,
                'contact_id' => isset($line['contact_id']) ? (int) $line['contact_id'] : null,
                'debit' => $debit,
                'credit' => $credit,
                'description' => isset($line['description']) ? (string) $line['description'] : null,
            ];

            $totalDebit += $debit;
            $totalCredit += $credit;
        }

        if (count($normalized) < 2) {
            throw ValidationException::withMessages([
                'lines' => ['سند حسابداری باید حداقل دو ردیف داشته باشد.'],
            ]);
        }

        if ($totalDebit !== $totalCredit) {
            throw ValidationException::withMessages([
                'lines' => ['جمع بدهکار و بستانکار سند باید برابر باشد.'],
            ]);
        }

        return DB::transaction(function () use ($description, $normalized, $meta): JournalEntry {
            $nextId = ((int) JournalEntry::max('id')) + 1;
            $entryNumber = 'JE-'.now()->format('Ymd').'-'.str_pad((string) $nextId, 6, '0', STR_PAD_LEFT);

            $entry = JournalEntry::create([
                'uuid' => (string) Str::uuid(),
                'entry_number' => $entryNumber,
                'branch_id' => $meta['branch_id'] ?? null,
                'entry_date' => $meta['entry_date'] ?? now()->toDateString(),
                'description' => $description,
                'reference_type' => $meta['reference_type'] ?? null,
                'reference_id' => $meta['reference_id'] ?? null,
                'status' => 'posted',
                'reversal_of_id' => $meta['reversal_of_id'] ?? null,
                'posted_at' => now(),
                'created_by' => $meta['created_by'] ?? null,
            ]);

            foreach ($normalized as $line) {
                JournalLine::create([
                    'journal_entry_id' => $entry->id,
                    'account_id' => $line['account_id'],
                    'contact_id' => $line['contact_id'],
                    'debit' => Money::format($line['debit']),
                    'credit' => Money::format($line['credit']),
                    'description' => $line['description'],
                ]);
            }

            return $entry->load(['lines.account']);
        });
    }

    /**
     * Create a reversing entry (debit/credit swapped) and mark the original as reversed.
     */
    public function reverse(JournalEntry $entry, string $reason, ?int $userId = null): JournalEntry
    {
        if ($entry->status === 'reversed') {
            $existing = JournalEntry::where('reversal_of_id', $entry->id)->first();
            if ($existing) {
                return $existing->load(['lines.account']);
            }
        }

        $entry->loadMissing('lines');
        $lines = $entry->lines->map(fn (JournalLine $line): array => [
            'account_id' => $line->account_id,
            'contact_id' => $line->contact_id,
            'debit' => Money::toMinor($line->credit),
            'credit' => Money::toMinor($line->debit),
            'description' => 'برگشت: '.($line->description ?? $entry->description),
        ])->all();

        $reversal = $this->post(
            "برگشت سند {$entry->entry_number}: {$reason}",
            $lines,
            [
                'branch_id' => $entry->branch_id,
                'entry_date' => now()->toDateString(),
                'reference_type' => 'reversal',
                'reference_id' => $entry->id,
                'reversal_of_id' => $entry->id,
                'created_by' => $userId,
            ]
        );

        $entry->update(['status' => 'reversed']);

        return $reversal;
    }

    public function postInvoiceIssued(Invoice $invoice, ?int $userId = null): ?JournalEntry
    {
        if ($invoice->is_proforma) {
            return null;
        }

        $totalMinor = Money::toMinor($invoice->total_amount);
        if ($totalMinor <= 0) {
            return null;
        }

        $existing = JournalEntry::where('reference_type', 'invoice')
            ->where('reference_id', $invoice->id)
            ->first();
        if ($existing) {
            return $existing;
        }

        $subtotalMinor = Money::toMinor($invoice->subtotal);
        $discountMinor = Money::toMinor($invoice->discount_amount);
        $taxMinor = Money::toMinor($invoice->tax_amount);
        if ($subtotalMinor <= 0) {
            // Legacy/direct invoices may only carry total_amount; derive the gross subtotal.
            $subtotalMinor = max(0, $totalMinor + $discountMinor - $taxMinor);
        }

        $lines = [[
            'code' => '1100',
            'debit' => $totalMinor,
            'credit' => 0,
            'contact_id' => $invoice->contact_id,
            'description' => "فاکتور {$invoice->invoice_number}",
        ]];

        if ($discountMinor > 0) {
            $lines[] = [
                'code' => '4900',
                'debit' => $discountMinor,
                'credit' => 0,
                'contact_id' => $invoice->contact_id,
                'description' => 'تخفیف فروش',
            ];
        }

        if ($subtotalMinor > 0) {
            $lines[] = [
                'code' => '4000',
                'debit' => 0,
                'credit' => $subtotalMinor,
                'contact_id' => $invoice->contact_id,
                'description' => 'درآمد خدمات',
            ];
        }

        if ($taxMinor > 0) {
            $lines[] = [
                'code' => '2200',
                'debit' => 0,
                'credit' => $taxMinor,
                'contact_id' => $invoice->contact_id,
                'description' => 'مالیات بر ارزش افزوده',
            ];
        }

        return $this->post("صدور فاکتور {$invoice->invoice_number}", $lines, [
            'branch_id' => $invoice->branch_id,
            'reference_type' => 'invoice',
            'reference_id' => $invoice->id,
            'created_by' => $userId,
        ]);
    }

    public function postPaymentReceived(Payment $payment, Invoice $invoice, ?int $userId = null): ?JournalEntry
    {
        $amountMinor = Money::toMinor($payment->amount);
        if ($amountMinor <= 0) {
            return null;
        }

        $existing = JournalEntry::where('reference_type', 'payment')
            ->where('reference_id', $payment->id)
            ->first();
        if ($existing) {
            return $existing;
        }

        $debitCode = $payment->method === 'credit' ? '2100' : '1010';

        return $this->post("دریافت وجه فاکتور {$invoice->invoice_number}", [
            [
                'code' => $debitCode,
                'debit' => $amountMinor,
                'credit' => 0,
                'contact_id' => $payment->contact_id,
                'description' => "دریافت وجه فاکتور {$invoice->invoice_number}",
            ],
            [
                'code' => '1100',
                'debit' => 0,
                'credit' => $amountMinor,
                'contact_id' => $payment->contact_id,
                'description' => "تسویه حساب فاکتور {$invoice->invoice_number}",
            ],
        ], [
            'branch_id' => $invoice->branch_id,
            'reference_type' => 'payment',
            'reference_id' => $payment->id,
            'created_by' => $userId,
        ]);
    }

    public function postInvoiceCancelled(Invoice $invoice, ?int $userId = null, ?string $reason = null): ?JournalEntry
    {
        if ($invoice->is_proforma) {
            return null;
        }

        $totalMinor = Money::toMinor($invoice->total_amount);
        if ($totalMinor <= 0) {
            return null;
        }

        $existing = JournalEntry::where('reference_type', 'invoice_cancel')
            ->where('reference_id', $invoice->id)
            ->first();
        if ($existing) {
            return $existing;
        }

        $subtotalMinor = Money::toMinor($invoice->subtotal);
        $discountMinor = Money::toMinor($invoice->discount_amount);
        $taxMinor = Money::toMinor($invoice->tax_amount);
        if ($subtotalMinor <= 0) {
            $subtotalMinor = max(0, $totalMinor + $discountMinor - $taxMinor);
        }

        $lines = [];

        if ($subtotalMinor > 0) {
            $lines[] = [
                'code' => '4000',
                'debit' => $subtotalMinor,
                'credit' => 0,
                'contact_id' => $invoice->contact_id,
                'description' => 'برگشت درآمد خدمات',
            ];
        }

        if ($taxMinor > 0) {
            $lines[] = [
                'code' => '2200',
                'debit' => $taxMinor,
                'credit' => 0,
                'contact_id' => $invoice->contact_id,
                'description' => 'برگشت مالیات بر ارزش افزوده',
            ];
        }

        $lines[] = [
            'code' => '1100',
            'debit' => 0,
            'credit' => $totalMinor,
            'contact_id' => $invoice->contact_id,
            'description' => "برگشت حساب فاکتور {$invoice->invoice_number}",
        ];

        if ($discountMinor > 0) {
            $lines[] = [
                'code' => '4900',
                'debit' => 0,
                'credit' => $discountMinor,
                'contact_id' => $invoice->contact_id,
                'description' => 'برگشت تخفیف فروش',
            ];
        }

        return $this->post(
            "برگشت سند لغو فاکتور {$invoice->invoice_number}".($reason ? " — {$reason}" : ''),
            $lines,
            [
                'branch_id' => $invoice->branch_id,
                'reference_type' => 'invoice_cancel',
                'reference_id' => $invoice->id,
                'created_by' => $userId,
            ]
        );
    }

    public function postCreditNote(CreditNote $creditNote, Invoice $invoice, ?int $userId = null): ?JournalEntry
    {
        $amountMinor = Money::toMinor($creditNote->amount);
        if ($amountMinor <= 0) {
            return null;
        }

        $existing = JournalEntry::where('reference_type', 'credit_note')
            ->where('reference_id', $creditNote->id)
            ->first();
        if ($existing) {
            return $existing;
        }

        $creditAccount = $creditNote->refund_method === 'cash' ? '1010' : '2100';
        $creditDescription = $creditNote->refund_method === 'cash'
            ? "بازپرداخت نقدی فاکتور {$invoice->invoice_number}"
            : "افزایش اعتبار کیف پول مشتری برای فاکتور {$invoice->invoice_number}";

        return $this->post("صدور اعتبارنامه {$creditNote->credit_note_number} برای فاکتور {$invoice->invoice_number}", [
            [
                'code' => '4910',
                'debit' => $amountMinor,
                'credit' => 0,
                'contact_id' => $creditNote->contact_id,
                'description' => $creditNote->reason ?: 'برگشت فروش و اعتبارنامه',
            ],
            [
                'code' => $creditAccount,
                'debit' => 0,
                'credit' => $amountMinor,
                'contact_id' => $creditNote->contact_id,
                'description' => $creditDescription,
            ],
        ], [
            'branch_id' => $invoice->branch_id,
            'reference_type' => 'credit_note',
            'reference_id' => $creditNote->id,
            'created_by' => $userId,
        ]);
    }

    public function postWalletTopup(Contact $contact, int $amountMinor, ?int $userId = null, string $description = 'افزایش اعتبار کیف پول مشتری'): ?JournalEntry
    {
        if ($amountMinor <= 0) {
            return null;
        }

        return $this->post($description, [
            [
                'code' => '1010',
                'debit' => $amountMinor,
                'credit' => 0,
                'contact_id' => $contact->id,
                'description' => $description,
            ],
            [
                'code' => '2100',
                'debit' => 0,
                'credit' => $amountMinor,
                'contact_id' => $contact->id,
                'description' => 'افزایش بدهی کیف پول مشتری',
            ],
        ], [
            'branch_id' => $contact->branch_id,
            'reference_type' => 'wallet_topup',
            'reference_id' => $contact->id,
            'created_by' => $userId,
        ]);
    }

    /**
     * @return array{accounts: array<int, array<string, mixed>>, total_debit: float, total_credit: float, balanced: bool}
     */
    public function trialBalance(?int $branchId = null, ?string $from = null, ?string $to = null): array
    {
        $this->ensureDefaultAccounts();

        $query = DB::table('journal_lines as jl')
            ->join('journal_entries as je', 'je.id', '=', 'jl.journal_entry_id')
            ->join('ledger_accounts as la', 'la.id', '=', 'jl.account_id')
            ->selectRaw('la.id, la.code, la.name, la.type, la.normal_balance, COALESCE(SUM(jl.debit), 0) as debit_total, COALESCE(SUM(jl.credit), 0) as credit_total')
            ->groupBy('la.id', 'la.code', 'la.name', 'la.type', 'la.normal_balance')
            ->orderBy('la.code');

        if ($branchId) {
            $query->where('je.branch_id', $branchId);
        }
        if ($from) {
            $query->whereDate('je.entry_date', '>=', $from);
        }
        if ($to) {
            $query->whereDate('je.entry_date', '<=', $to);
        }

        $rows = $query->get()->map(function ($row): array {
            $debitMinor = Money::toMinor($row->debit_total);
            $creditMinor = Money::toMinor($row->credit_total);
            $balanceMinor = $row->normal_balance === 'debit'
                ? $debitMinor - $creditMinor
                : $creditMinor - $debitMinor;

            return [
                'account_id' => (int) $row->id,
                'code' => $row->code,
                'name' => $row->name,
                'type' => $row->type,
                'normal_balance' => $row->normal_balance,
                'debit_total' => Money::toFloat($debitMinor),
                'credit_total' => Money::toFloat($creditMinor),
                'balance' => Money::toFloat($balanceMinor),
            ];
        })->all();

        $totalDebit = round(array_sum(array_column($rows, 'debit_total')), 2);
        $totalCredit = round(array_sum(array_column($rows, 'credit_total')), 2);

        return [
            'accounts' => $rows,
            'total_debit' => $totalDebit,
            'total_credit' => $totalCredit,
            'balanced' => abs($totalDebit - $totalCredit) < 0.001,
        ];
    }
}
