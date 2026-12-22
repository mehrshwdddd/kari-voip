<?php

namespace App\Services\Billing;

use App\Models\AccountingLog;
use App\Models\CompanyProfile;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\InvoiceInstallment;
use App\Models\InvoiceItem;
use App\Services\Accounting\LedgerService;
use App\Services\ModuleSettingsManager;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class InvoiceService
{
    public function __construct(
        private readonly ?ModuleSettingsManager $moduleSettings = null
    ) {}

    /**
     * Calculate line item totals and overall invoice subtotal, discount, tax, and total amount.
     * All internal calculations use exact integer minor units.
     *
     * @param  array<int, array<string, mixed>>  $rawItems
     * @return array{
     *   subtotal: float,
     *   discount_amount: float,
     *   tax_amount: float,
     *   total_amount: float,
     *   items: array<int, array<string, mixed>>
     * }
     */
    public function calculateTotals(array $rawItems, ?float $defaultTaxPercent = null): array
    {
        $resolvedDefaultTaxPercent = $defaultTaxPercent ?? (float) ($this->settingsManager()->value('billing', 'vat_rate', 9.0));
        $defaultTaxBps = Money::basisPoints($resolvedDefaultTaxPercent);

        $subtotalMinor = 0;
        $totalDiscountMinor = 0;
        $totalTaxMinor = 0;
        $grandTotalMinor = 0;
        $calculatedItems = [];

        foreach ($rawItems as $item) {
            $qtyMinor = max(1, Money::toMinor($item['quantity'] ?? 1));
            $unitMinor = max(0, Money::toMinor($item['unit_price'] ?? 0));

            // quantity and unit price are both in minor units -> /100 gives line gross in minor units
            $lineGrossMinor = intdiv($qtyMinor * $unitMinor + 50, 100);

            $discountBps = Money::basisPoints($item['discount_percent'] ?? 0);
            $providedDiscountMinor = isset($item['discount_amount']) ? Money::toMinor($item['discount_amount']) : 0;
            $discountMinor = $providedDiscountMinor > 0
                ? min($lineGrossMinor, $providedDiscountMinor)
                : intdiv($lineGrossMinor * $discountBps + 5000, 10000);

            $taxableMinor = max(0, $lineGrossMinor - $discountMinor);
            $taxBps = array_key_exists('tax_percent', $item)
                ? Money::basisPoints($item['tax_percent'])
                : $defaultTaxBps;
            $taxMinor = intdiv($taxableMinor * $taxBps + 5000, 10000);
            $lineTotalMinor = $taxableMinor + $taxMinor;

            $subtotalMinor += $lineGrossMinor;
            $totalDiscountMinor += $discountMinor;
            $totalTaxMinor += $taxMinor;
            $grandTotalMinor += $lineTotalMinor;

            $calculatedItems[] = [
                'name' => (string) ($item['name'] ?? 'خدمت / کالا'),
                'description' => $item['description'] ?? null,
                'quantity' => Money::toFloat($qtyMinor),
                'unit_price' => Money::toFloat($unitMinor),
                'discount_percent' => round($discountBps / 100, 2),
                'discount_amount' => Money::toFloat($discountMinor),
                'tax_percent' => round($taxBps / 100, 2),
                'tax_amount' => Money::toFloat($taxMinor),
                'total_amount' => Money::toFloat($lineTotalMinor),
                'service_id' => $item['service_id'] ?? null,
            ];
        }

        return [
            'subtotal' => Money::toFloat($subtotalMinor),
            'discount_amount' => Money::toFloat($totalDiscountMinor),
            'tax_amount' => Money::toFloat($totalTaxMinor),
            'total_amount' => Money::toFloat($grandTotalMinor),
            'items' => $calculatedItems,
        ];
    }

    /**
     * Create an invoice with items and automatically record an accounting log debit entry.
     *
     * @param  array<string, mixed>  $data
     */
    public function createInvoice(array $data, ?int $userId = null): Invoice
    {
        return DB::transaction(function () use ($data, $userId): Invoice {
            $branchId = isset($data['branch_id']) ? (int) $data['branch_id'] : null;
            $billingSettings = $this->settingsManager()->get('billing', $branchId);
            $defaultPrefix = (string) ($billingSettings['invoice_prefix'] ?? 'VR-');
            $defaultDueDays = max(1, (int) ($billingSettings['default_due_days'] ?? 7));
            $defaultVatRate = (float) ($billingSettings['vat_rate'] ?? 9.0);
            $currency = strtoupper((string) ($data['currency'] ?? ($billingSettings['currency'] ?? 'IRT')));
            if (! in_array($currency, ['IRR', 'IRT'], true)) {
                $currency = 'IRT';
            }

            $company = CompanyProfile::firstOrCreate(['id' => 1], [
                'name' => 'VoiceReach OS',
                'invoice_prefix' => $defaultPrefix,
                'invoice_counter' => 1000,
            ]);
            // Lock the counter row so concurrent invoices never get duplicate numbers.
            $company = CompanyProfile::whereKey($company->id)->lockForUpdate()->firstOrFail();

            $prefix = $company->invoice_prefix ?: $defaultPrefix;
            $invoiceNumber = ! empty($data['invoice_number'])
                ? (string) $data['invoice_number']
                : ($prefix.$company->invoice_counter);

            $company->increment('invoice_counter');

            $totals = $this->calculateTotals($data['items'] ?? [], $defaultVatRate);
            $subtotalMinor = Money::toMinor($totals['subtotal']);
            $discountMinor = Money::toMinor($totals['discount_amount']);
            $taxMinor = Money::toMinor($totals['tax_amount']);
            $totalMinor = Money::toMinor($totals['total_amount']);

            $invoice = Invoice::create([
                'branch_id' => $branchId,
                'invoice_number' => $invoiceNumber,
                'contact_id' => $data['contact_id'],
                'status' => $data['status'] ?? 'sent',
                'type' => $data['type'] ?? 'service',
                'is_proforma' => (bool) ($data['is_proforma'] ?? false),
                'issue_date' => $data['issue_date'] ?? now()->toDateString(),
                'due_date' => $data['due_date'] ?? now()->addDays($defaultDueDays)->toDateString(),
                'subtotal' => Money::format($subtotalMinor),
                'discount_amount' => Money::format($discountMinor),
                'tax_amount' => Money::format($taxMinor),
                'total_amount' => Money::format($totalMinor),
                'paid_amount' => '0.00',
                'remaining_amount' => Money::format($totalMinor),
                'currency' => $currency,
                'notes' => $data['notes'] ?? null,
                'appointment_id' => $data['appointment_id'] ?? null,
                'created_by' => $userId,
                'sent_at' => now(),
            ]);

            foreach ($totals['items'] as $calcItem) {
                InvoiceItem::create(array_merge($calcItem, [
                    'invoice_id' => $invoice->id,
                    'created_at' => now(),
                ]));
            }

            // Proforma invoices do not affect the ledger until converted to an official invoice.
            if ($invoice->is_proforma) {
                return $invoice->load(['items', 'contact', 'branch', 'payments']);
            }

            $contact = Contact::whereKey($invoice->contact_id)->lockForUpdate()->firstOrFail();
            $newDebtMinor = Money::toMinor($contact->total_debt) + $totalMinor;
            $contact->update(['total_debt' => Money::format($newDebtMinor)]);

            AccountingLog::create([
                'branch_id' => $invoice->branch_id,
                'reference_type' => 'invoice',
                'reference_id' => $invoice->id,
                'contact_id' => $contact->id,
                'debit' => Money::format($totalMinor),
                'credit' => '0.00',
                'balance_after' => Money::format($newDebtMinor),
                'description' => "صدور فاکتور شماره {$invoice->invoice_number}",
                'created_by' => $userId,
                'created_at' => now(),
            ]);

            app(LedgerService::class)->postInvoiceIssued($invoice, $userId);

            return $invoice->load(['items', 'contact', 'branch', 'payments']);
        });
    }

    /**
     * Convert a Proforma invoice into an official invoice and record its ledger debit.
     */
    public function convertProformaToOfficial(Invoice $invoice, ?int $userId = null): Invoice
    {
        return DB::transaction(function () use ($invoice, $userId): Invoice {
            $locked = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();

            if (! $locked->is_proforma) {
                throw ValidationException::withMessages([
                    'invoice' => ['این سند از قبل فاکتور رسمی است.'],
                ]);
            }

            $officialNumber = 'INV-'.now()->format('Ymd').'-'.str_pad((string) $locked->id, 4, '0', STR_PAD_LEFT);
            $totalMinor = Money::toMinor($locked->total_amount);
            $currency = $locked->currency ?: (string) config('voicereach.module_defaults.billing.currency', 'IRT');

            $locked->update([
                'proforma_number' => $locked->proforma_number ?: $locked->invoice_number,
                'invoice_number' => $officialNumber,
                'is_proforma' => false,
                'converted_at' => now(),
                'status' => $locked->status === 'draft' ? 'sent' : $locked->status,
                'currency' => $currency,
            ]);

            $alreadyLogged = AccountingLog::where('reference_type', 'invoice')
                ->where('reference_id', $locked->id)
                ->exists();

            if (! $alreadyLogged && $totalMinor > 0) {
                $contact = Contact::whereKey($locked->contact_id)->lockForUpdate()->firstOrFail();
                $newDebtMinor = Money::toMinor($contact->total_debt) + $totalMinor;
                $contact->update(['total_debt' => Money::format($newDebtMinor)]);

                AccountingLog::create([
                    'branch_id' => $locked->branch_id,
                    'reference_type' => 'invoice',
                    'reference_id' => $locked->id,
                    'contact_id' => $contact->id,
                    'debit' => Money::format($totalMinor),
                    'credit' => '0.00',
                    'balance_after' => Money::format($newDebtMinor),
                    'description' => "تبدیل پیش‌فاکتور به فاکتور رسمی شماره {$officialNumber}",
                    'created_by' => $userId,
                    'created_at' => now(),
                ]);
            }

            if (! $alreadyLogged) {
                app(LedgerService::class)->postInvoiceIssued($locked->fresh(), $userId);
            }

            return $locked->fresh(['items', 'contact', 'branch', 'payments']);
        });
    }

    /**
     * Cancel an invoice and record a reversing ledger entry for the unpaid balance.
     */
    public function cancelInvoice(Invoice $invoice, ?int $userId = null, ?string $reason = null): Invoice
    {
        return DB::transaction(function () use ($invoice, $userId, $reason): Invoice {
            $locked = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();

            if ($locked->status === 'cancelled') {
                return $locked;
            }

            $totalMinor = Money::toMinor($locked->total_amount);
            $paidMinor = Money::toMinor($locked->paid_amount);
            $remainingMinor = max(0, $totalMinor - $paidMinor);

            if ($remainingMinor > 0) {
                $contact = Contact::whereKey($locked->contact_id)->lockForUpdate()->firstOrFail();
                $newDebtMinor = max(0, Money::toMinor($contact->total_debt) - $remainingMinor);
                $contact->update(['total_debt' => Money::format($newDebtMinor)]);

                AccountingLog::create([
                    'branch_id' => $locked->branch_id,
                    'reference_type' => 'invoice_cancel',
                    'reference_id' => $locked->id,
                    'contact_id' => $contact->id,
                    'debit' => '0.00',
                    'credit' => Money::format($remainingMinor),
                    'balance_after' => Money::format($newDebtMinor),
                    'description' => "برگشت سند لغو فاکتور شماره {$locked->invoice_number}".($reason ? " — {$reason}" : ''),
                    'created_by' => $userId,
                    'created_at' => now(),
                ]);
            }

            app(LedgerService::class)->postInvoiceCancelled($locked, $userId, $reason);

            InvoiceInstallment::where('invoice_id', $locked->id)
                ->where('status', 'pending')
                ->update(['status' => 'cancelled']);

            $locked->update([
                'status' => 'cancelled',
                'cancelled_at' => now(),
                'remaining_amount' => '0.00',
                'is_locked' => true,
            ]);

            return $locked->fresh(['items', 'contact', 'branch', 'payments']);
        });
    }

    /**
     * Build the structured payload and animation stages for the dqnamo InvoiceReceiptPrinter component.
     *
     * @return array<string, mixed>
     */
    public function getReceiptPrinterPayload(Invoice $invoice): array
    {
        $invoice->loadMissing(['items', 'contact', 'branch', 'payments']);
        $company = CompanyProfile::first();

        return [
            'printer_engine' => 'dqnamo-thermal-v2',
            'duration_ms' => 800,
            'paper_width_mm' => 80,
            'stages' => [
                ['stage' => 'initializing', 'label' => 'آماده‌سازی چاپگر حرارتی...', 'progress' => 10],
                ['stage' => 'printing_header', 'label' => 'چاپ سربرگ و مشخصات سازمان...', 'progress' => 25],
                ['stage' => 'printing_items', 'label' => 'چاپ ردیف‌های خدمات و اقلام...', 'progress' => 55],
                ['stage' => 'printing_totals', 'label' => 'محاسبه جمع کل، تخفیف و مالیات...', 'progress' => 75],
                ['stage' => 'printing_qr', 'label' => 'ثبت بارکد رهگیری و مهر دیجیتال...', 'progress' => 90],
                ['stage' => 'cutting_paper', 'label' => 'برش خودکار کاغذ رسید...', 'progress' => 98],
                ['stage' => 'completed', 'label' => 'رسید صادر و آماده تحویل است', 'progress' => 100],
            ],
            'receipt' => [
                'company_name' => $company?->name ?? 'VoiceReach OS',
                'company_phone' => $company?->phone ?? '02188889999',
                'branch_name' => $invoice->branch?->name ?? 'شعبه مرکزی',
                'invoice_number' => $invoice->invoice_number,
                'issue_date' => $invoice->issue_date?->toDateString(),
                'status' => $invoice->status,
                'currency' => $invoice->currency ?: 'IRT',
                'customer_name' => $invoice->contact?->full_name ?? 'مشتری',
                'customer_phone' => $invoice->contact?->phone_primary ?? '-',
                'items' => $invoice->items->map(fn ($i) => [
                    'name' => $i->name,
                    'quantity' => (float) $i->quantity,
                    'unit_price' => (float) $i->unit_price,
                    'discount_amount' => (float) $i->discount_amount,
                    'tax_amount' => (float) $i->tax_amount,
                    'total_amount' => (float) $i->total_amount,
                ])->all(),
                'subtotal' => (float) $invoice->subtotal,
                'discount_amount' => (float) $invoice->discount_amount,
                'tax_amount' => (float) $invoice->tax_amount,
                'total_amount' => (float) $invoice->total_amount,
                'paid_amount' => (float) $invoice->paid_amount,
                'remaining_amount' => (float) $invoice->remaining_amount,
                'qr_verification' => "VRO://INVOICE/{$invoice->uuid}",
            ],
        ];
    }

    /**
     * Generate a clean RTL Persian HTML document suitable for PDF/Print export.
     */
    public function generatePrintableHtml(Invoice $invoice): string
    {
        $payload = $this->getReceiptPrinterPayload($invoice)['receipt'];
        $unitLabel = strtoupper((string) ($payload['currency'] ?? 'IRT')) === 'IRR' ? 'ریال' : 'تومان';
        $rowsHtml = '';

        foreach ($payload['items'] as $idx => $item) {
            $num = $idx + 1;
            $price = number_format($item['unit_price']);
            $tot = number_format($item['total_amount']);
            $escapedName = htmlspecialchars((string) $item['name'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $escapedQty = htmlspecialchars((string) $item['quantity'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $rowsHtml .= "<tr><td>{$num}</td><td>{$escapedName}</td><td>{$escapedQty}</td><td>{$price}</td><td>{$tot}</td></tr>";
        }

        $totalFormatted = number_format($payload['total_amount']);
        $e = static fn ($value): string => htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $companyName = $e($payload['company_name']);
        $invoiceNumber = $e($payload['invoice_number']);
        $customerName = $e($payload['customer_name']);
        $customerPhone = $e($payload['customer_phone']);
        $issueDate = $e($payload['issue_date']);
        $unitLabel = $e($unitLabel);

        return <<<HTML
<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<title>فاکتور {$invoiceNumber}</title>
<style>
  body { font-family: 'IranYekan', Tahoma, sans-serif; direction: rtl; padding: 24px; color: #0f172a; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: right; font-size: 13px; }
  th { background: #f1f5f9; }
</style>
</head>
<body>
  <h2>{$companyName} — صورت‌حساب رسمی ({$invoiceNumber})</h2>
  <p>مشتری: <strong>{$customerName}</strong> ({$customerPhone}) | تاریخ: {$issueDate}</p>
  <table>
    <thead>
      <tr><th>#</th><th>شرح کالا / خدمت</th><th>تعداد</th><th>فی ({$unitLabel})</th><th>مبلغ کل ({$unitLabel})</th></tr>
    </thead>
    <tbody>{$rowsHtml}</tbody>
  </table>
  <h3>مبلغ قابل پرداخت: {$totalFormatted} {$unitLabel}</h3>
</body>
</html>
HTML;
    }

    private function settingsManager(): ModuleSettingsManager
    {
        return $this->moduleSettings ?? app(ModuleSettingsManager::class);
    }
}
