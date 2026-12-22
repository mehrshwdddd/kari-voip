<?php

namespace App\Services\Billing;

use App\Models\AccountingLog;
use App\Models\Cheque;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\Payment;
use App\Services\Accounting\LedgerService;
use App\Services\CRM\LoyaltyService;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

final class PaymentService
{
    /**
     * Record a payment against an invoice and automatically update accounting logs and customer debt/wallet.
     * Uses locked rows, integer minor-unit arithmetic and rejects cancelled or overpaid invoices.
     *
     * @param  array<string, mixed>  $data
     */
    public function recordPayment(Invoice $invoice, array $data, ?int $userId = null): Payment
    {
        $amountMinor = Money::toMinor($data['amount'] ?? 0);
        if ($amountMinor <= 0) {
            throw ValidationException::withMessages([
                'amount' => ['مبلغ پرداخت باید بزرگ‌تر از صفر باشد.'],
            ]);
        }

        $method = (string) ($data['method'] ?? 'card');

        return DB::transaction(function () use ($invoice, $data, $userId, $amountMinor, $method): Payment {
            $lockedInvoice = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();

            if (in_array($lockedInvoice->status, ['cancelled', 'refunded'], true)) {
                throw ValidationException::withMessages([
                    'invoice' => ['برای فاکتور لغو یا بازپرداخت‌شده امکان ثبت پرداخت وجود ندارد.'],
                ]);
            }

            $totalMinor = Money::toMinor($lockedInvoice->total_amount);
            $paidMinor = Money::toMinor($lockedInvoice->paid_amount);
            $remainingMinor = max(0, $totalMinor - $paidMinor);

            if ($remainingMinor <= 0) {
                throw ValidationException::withMessages([
                    'amount' => ['این فاکتور تسویه شده و مانده‌ای برای پرداخت ندارد.'],
                ]);
            }

            if ($amountMinor > $remainingMinor) {
                throw ValidationException::withMessages([
                    'amount' => ['مبلغ پرداخت از مانده فاکتور بیشتر است.'],
                ]);
            }

            $contact = Contact::whereKey($lockedInvoice->contact_id)->lockForUpdate()->firstOrFail();

            // If paying from customer wallet (credit_balance), verify sufficient balance
            if ($method === 'credit') {
                $balanceMinor = Money::toMinor($contact->credit_balance);
                if ($balanceMinor < $amountMinor) {
                    throw ValidationException::withMessages([
                        'amount' => ['موجودی کیف پول مشتری برای پرداخت این مبلغ کافی نیست.'],
                    ]);
                }
                $contact->update([
                    'credit_balance' => Money::format($balanceMinor - $amountMinor),
                ]);
            }

            $payment = Payment::create([
                'invoice_id' => $lockedInvoice->id,
                'contact_id' => $contact->id,
                'amount' => Money::format($amountMinor),
                'method' => $method,
                'gateway_name' => $data['gateway_name'] ?? ($method === 'gateway' ? 'zarinpal' : null),
                'gateway_ref' => $data['gateway_ref'] ?? ($method === 'gateway' ? null : 'REF-'.strtoupper(Str::random(8))),
                'gateway_response' => $data['gateway_response'] ?? ($method === 'gateway' ? [] : ['verified' => true]),
                'status' => 'completed',
                'paid_at' => now(),
                'notes' => $data['notes'] ?? null,
                'processed_by' => $userId,
            ]);

            if ($method === 'cheque' && ! empty($data['cheque_number'])) {
                Cheque::create([
                    'payment_id' => $payment->id,
                    'contact_id' => $contact->id,
                    'cheque_number' => (string) $data['cheque_number'],
                    'bank_name' => (string) ($data['bank_name'] ?? 'بانک ملت'),
                    'branch_name' => $data['branch_name'] ?? null,
                    'amount' => Money::format($amountMinor),
                    'due_date' => $data['due_date'] ?? now()->addDays(30)->toDateString(),
                    'status' => 'pending',
                ]);
            }

            $this->applyPaymentEffects($lockedInvoice, $contact, $payment, $amountMinor, $method, $userId);

            return $payment->fresh();
        });
    }

    /**
     * Create a real payment link through an Iranian gateway (ZarinPal v4 / IDPay v1.1).
     *
     * @return array{gateway: string, authority: string, payment_url: string, amount: float, amount_rial: int, payment_id: int}
     */
    public function createGatewayPaymentLink(Invoice $invoice, string $gateway = 'zarinpal'): array
    {
        $gateway = strtolower(trim($gateway));
        if (! in_array($gateway, ['zarinpal', 'idpay'], true)) {
            throw ValidationException::withMessages([
                'gateway' => ['درگاه پرداخت پشتیبانی نمی‌شود. درگاه‌های مجاز: zarinpal و idpay.'],
            ]);
        }

        $config = (array) config("services.payment_gateways.{$gateway}", []);
        if ($gateway === 'zarinpal' && empty($config['merchant_id'])) {
            throw ValidationException::withMessages([
                'gateway' => ['درگاه زرین‌پال پیکربندی نشده است (ZARINPAL_MERCHANT_ID).'],
            ]);
        }
        if ($gateway === 'idpay' && empty($config['api_key'])) {
            throw ValidationException::withMessages([
                'gateway' => ['درگاه آیدی‌پی پیکربندی نشده است (IDPAY_API_KEY).'],
            ]);
        }

        $pending = DB::transaction(function () use ($invoice, $gateway, $config): array {
            $lockedInvoice = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();

            if (in_array($lockedInvoice->status, ['cancelled', 'refunded'], true)) {
                throw ValidationException::withMessages([
                    'invoice' => ['برای فاکتور لغو یا بازپرداخت‌شده امکان ایجاد لینک پرداخت وجود ندارد.'],
                ]);
            }

            $totalMinor = Money::toMinor($lockedInvoice->total_amount);
            $paidMinor = Money::toMinor($lockedInvoice->paid_amount);
            $remainingMinor = max(0, $totalMinor - $paidMinor);

            if ($remainingMinor <= 0) {
                throw ValidationException::withMessages([
                    'invoice' => ['این فاکتور تسویه شده و مانده‌ای برای پرداخت آنلاین ندارد.'],
                ]);
            }

            $contact = Contact::whereKey($lockedInvoice->contact_id)->lockForUpdate()->firstOrFail();
            $currency = strtoupper((string) ($lockedInvoice->currency ?: ($config['currency'] ?? 'IRT')));
            $rialAmount = $this->toGatewayRial($remainingMinor, $currency);

            if ($rialAmount <= 0) {
                throw ValidationException::withMessages([
                    'amount' => ['مبلغ فاکتور برای پرداخت آنلاین معتبر نیست.'],
                ]);
            }

            $payment = Payment::create([
                'invoice_id' => $lockedInvoice->id,
                'contact_id' => $contact->id,
                'amount' => Money::format($remainingMinor),
                'method' => 'gateway',
                'gateway_name' => $gateway,
                'gateway_ref' => null,
                'gateway_response' => [],
                'status' => 'pending',
                'paid_at' => null,
                'notes' => "در انتظار تایید درگاه {$gateway}",
                'processed_by' => null,
            ]);

            return [
                'payment' => $payment,
                'invoice' => $lockedInvoice,
                'contact' => $contact,
                'amount_minor' => $remainingMinor,
                'amount_rial' => $rialAmount,
            ];
        });

        /** @var Payment $payment */
        $payment = $pending['payment'];
        $invoiceLocked = $pending['invoice'];
        $contact = $pending['contact'];
        $amountMinor = (int) $pending['amount_minor'];
        $rialAmount = (int) $pending['amount_rial'];

        try {
            if ($gateway === 'zarinpal') {
                $result = $this->requestZarinpal($invoiceLocked, $contact, $payment, $amountMinor, $rialAmount, $config);
            } else {
                $result = $this->requestIdpay($invoiceLocked, $contact, $payment, $amountMinor, $rialAmount, $config);
            }
        } catch (Throwable $e) {
            $this->markGatewayFailed($payment, ['error' => $e->getMessage()]);

            if ($e instanceof ValidationException) {
                throw $e;
            }

            throw ValidationException::withMessages([
                'gateway' => ['خطا در ارتباط با درگاه پرداخت: '.$e->getMessage()],
            ]);
        }

        $payment->update([
            'gateway_ref' => $result['authority'],
            'gateway_response' => [
                'authority' => $result['authority'],
                'code' => $result['code'] ?? null,
                'amount_rial' => $rialAmount,
            ],
        ]);

        return [
            'gateway' => $gateway,
            'authority' => $result['authority'],
            'payment_url' => $result['payment_url'],
            'amount' => Money::toFloat($amountMinor),
            'amount_rial' => $rialAmount,
            'payment_id' => $payment->id,
        ];
    }

    /**
     * Verify a gateway callback/webhook and record the payment exactly once.
     *
     * @param  array<string, mixed>  $payload
     * @return array{success: bool, already_verified?: bool, message: string, payment?: Payment}
     */
    public function verifyGatewayCallback(string $gateway, array $payload): array
    {
        $gateway = strtolower(trim($gateway));

        return match ($gateway) {
            'zarinpal' => $this->verifyZarinpal($payload),
            'idpay' => $this->verifyIdpay($payload),
            default => throw ValidationException::withMessages([
                'gateway' => ['درگاه پرداخت پشتیبانی نمی‌شود.'],
            ]),
        };
    }

    /**
     * @param  array<string, mixed>  $config
     * @return array{authority: string, payment_url: string, code: mixed}
     */
    private function requestZarinpal(
        Invoice $invoice,
        Contact $contact,
        Payment $payment,
        int $amountMinor,
        int $rialAmount,
        array $config
    ): array {
        $merchantId = (string) $config['merchant_id'];
        $sandbox = (bool) ($config['sandbox'] ?? true);
        $url = $sandbox
            ? 'https://sandbox.zarinpal.com/pg/v4/payment/request.json'
            : 'https://api.zarinpal.com/pg/v4/payment/request.json';

        $response = Http::acceptJson()->asJson()->timeout(15)->post($url, [
            'merchant_id' => $merchantId,
            'amount' => $rialAmount,
            'callback_url' => $this->callbackUrl('zarinpal', $config),
            'description' => "پرداخت فاکتور {$invoice->invoice_number}",
            'metadata' => [
                'mobile' => $contact->phone_primary,
                'order_id' => $payment->uuid,
            ],
        ]);

        $json = $response->json();
        $authority = (string) data_get($json, 'data.authority', '');
        $code = data_get($json, 'data.code');

        if (! $response->successful() || (int) $code !== 100 || $authority === '') {
            $errors = data_get($json, 'errors');
            $message = is_array($errors) ? implode(' ', array_map('strval', $errors)) : 'پاسخ نامعتبر از زرین‌پال';

            $this->markGatewayFailed($payment, [
                'stage' => 'request',
                'code' => $code,
                'errors' => $errors,
            ]);

            throw ValidationException::withMessages([
                'gateway' => ["ایجاد تراکنش زرین‌پال ناموفق بود: {$message}"],
            ]);
        }

        $paymentUrl = $sandbox
            ? "https://sandbox.zarinpal.com/pg/StartPay/{$authority}"
            : "https://www.zarinpal.com/pg/StartPay/{$authority}";

        return [
            'authority' => $authority,
            'payment_url' => $paymentUrl,
            'code' => $code,
        ];
    }

    /**
     * @param  array<string, mixed>  $config
     * @return array{authority: string, payment_url: string, code: mixed}
     */
    private function requestIdpay(
        Invoice $invoice,
        Contact $contact,
        Payment $payment,
        int $amountMinor,
        int $rialAmount,
        array $config
    ): array {
        $sandbox = (bool) ($config['sandbox'] ?? true);

        $response = Http::withHeaders([
            'X-API-KEY' => (string) $config['api_key'],
            'X-SANDBOX' => $sandbox ? '1' : '0',
        ])->acceptJson()->asJson()->timeout(15)->post('https://api.idpay.ir/v1.1/payment', [
            'order_id' => $payment->uuid,
            'amount' => $rialAmount,
            'callback' => $this->callbackUrl('idpay', $config),
            'phone' => $contact->phone_primary,
            'desc' => "پرداخت فاکتور {$invoice->invoice_number}",
        ]);

        $json = $response->json();
        $authority = (string) (data_get($json, 'id') ?? '');
        $link = (string) (data_get($json, 'link') ?? '');
        $code = data_get($json, 'code') ?? data_get($json, 'status');

        if (! $response->successful() || $authority === '' || $link === '') {
            $message = (string) (data_get($json, 'message') ?? 'پاسخ نامعتبر از آیدی‌پی');

            $this->markGatewayFailed($payment, [
                'stage' => 'request',
                'code' => $code,
                'response' => $json,
            ]);

            throw ValidationException::withMessages([
                'gateway' => ["ایجاد تراکنش آیدی‌پی ناموفق بود: {$message}"],
            ]);
        }

        return [
            'authority' => $authority,
            'payment_url' => $link,
            'code' => $code,
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{success: bool, already_verified?: bool, message: string, payment?: Payment}
     */
    private function verifyZarinpal(array $payload): array
    {
        $authority = trim((string) ($payload['Authority'] ?? $payload['authority'] ?? ''));
        if ($authority === '') {
            throw ValidationException::withMessages([
                'Authority' => ['کد Authority در پاسخ درگاه ارسال نشده است.'],
            ]);
        }

        $payment = Payment::where('gateway_name', 'zarinpal')->where('gateway_ref', $authority)->first();
        if (! $payment) {
            throw ValidationException::withMessages([
                'Authority' => ['تراکنش زرین‌پال با این کد یافت نشد.'],
            ]);
        }

        if ($payment->status === 'completed') {
            return [
                'success' => true,
                'already_verified' => true,
                'payment' => $payment,
                'message' => 'این پرداخت قبلاً تایید و ثبت شده است.',
            ];
        }

        $status = strtoupper(trim((string) ($payload['Status'] ?? $payload['status'] ?? '')));
        if ($status !== '' && $status !== 'OK') {
            $this->markGatewayFailed($payment, ['stage' => 'callback', 'status' => $status]);

            return [
                'success' => false,
                'payment' => $payment->fresh(),
                'message' => 'پرداخت توسط کاربر لغو شد یا ناموفق بود.',
            ];
        }

        $config = (array) config('services.payment_gateways.zarinpal', []);
        $merchantId = (string) ($config['merchant_id'] ?? '');
        $sandbox = (bool) ($config['sandbox'] ?? true);
        $url = $sandbox
            ? 'https://sandbox.zarinpal.com/pg/v4/payment/verify.json'
            : 'https://api.zarinpal.com/pg/v4/payment/verify.json';

        $invoice = $payment->invoice;
        $currency = strtoupper((string) ($invoice?->currency ?: 'IRT'));
        $rialAmount = $this->toGatewayRial(Money::toMinor($payment->amount), $currency);

        try {
            $response = Http::acceptJson()->asJson()->timeout(15)->post($url, [
                'merchant_id' => $merchantId,
                'amount' => $rialAmount,
                'authority' => $authority,
            ]);
        } catch (ConnectionException|Throwable $e) {
            $this->markGatewayFailed($payment, ['stage' => 'verify', 'error' => $e->getMessage()]);

            return [
                'success' => false,
                'payment' => $payment->fresh(),
                'message' => 'ارتباط با درگاه زرین‌پال برای تایید پرداخت برقرار نشد.',
            ];
        }

        $json = $response->json();
        $code = (int) data_get($json, 'data.code', 0);
        if (! $response->successful() || ! in_array($code, [100, 101], true)) {
            $errors = data_get($json, 'errors');
            $this->markGatewayFailed($payment, [
                'stage' => 'verify',
                'code' => $code,
                'errors' => $errors,
            ]);

            return [
                'success' => false,
                'payment' => $payment->fresh(),
                'message' => 'تایید پرداخت توسط زرین‌پال ناموفق بود.',
            ];
        }

        return $this->finalizeGatewayPayment($payment, [
            'authority' => $authority,
            'ref_id' => (string) data_get($json, 'data.ref_id', ''),
            'card_pan' => data_get($json, 'data.card_pan'),
            'code' => $code,
            'amount_rial' => $rialAmount,
        ]);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{success: bool, already_verified?: bool, message: string, payment?: Payment}
     */
    private function verifyIdpay(array $payload): array
    {
        $id = trim((string) ($payload['id'] ?? ''));
        $orderId = trim((string) ($payload['order_id'] ?? ''));

        if ($id === '') {
            throw ValidationException::withMessages([
                'id' => ['شناسه پرداخت آیدی‌پی ارسال نشده است.'],
            ]);
        }

        $payment = Payment::where('gateway_name', 'idpay')->where('gateway_ref', $id)->first();
        if (! $payment || ($orderId !== '' && $orderId !== $payment->uuid)) {
            throw ValidationException::withMessages([
                'id' => ['تراکنش آیدی‌پی با این شناسه یافت نشد.'],
            ]);
        }

        if ($payment->status === 'completed') {
            return [
                'success' => true,
                'already_verified' => true,
                'payment' => $payment,
                'message' => 'این پرداخت قبلاً تایید و ثبت شده است.',
            ];
        }

        $callbackStatus = (int) ($payload['status'] ?? 0);
        if ($callbackStatus !== 0 && ! in_array($callbackStatus, [100, 101], true) && ! in_array($callbackStatus, [10, 11], true)) {
            if ($callbackStatus >= 6) {
                $this->markGatewayFailed($payment, ['stage' => 'callback', 'status' => $callbackStatus]);

                return [
                    'success' => false,
                    'payment' => $payment->fresh(),
                    'message' => 'پرداخت آیدی‌پی ناموفق بود یا لغو شد.',
                ];
            }
        }

        $config = (array) config('services.payment_gateways.idpay', []);
        $sandbox = (bool) ($config['sandbox'] ?? true);

        $invoice = $payment->invoice;
        $currency = strtoupper((string) ($invoice?->currency ?: 'IRT'));
        $expectedRial = $this->toGatewayRial(Money::toMinor($payment->amount), $currency);

        try {
            $response = Http::withHeaders([
                'X-API-KEY' => (string) ($config['api_key'] ?? ''),
                'X-SANDBOX' => $sandbox ? '1' : '0',
            ])->acceptJson()->asJson()->timeout(15)->post('https://api.idpay.ir/v1.1/payment/verify', [
                'id' => $id,
                'order_id' => $payment->uuid,
            ]);
        } catch (Throwable $e) {
            $this->markGatewayFailed($payment, ['stage' => 'verify', 'error' => $e->getMessage()]);

            return [
                'success' => false,
                'payment' => $payment->fresh(),
                'message' => 'ارتباط با درگاه آیدی‌پی برای تایید پرداخت برقرار نشد.',
            ];
        }

        $json = $response->json();
        $status = (int) (data_get($json, 'status') ?? data_get($json, 'data.status') ?? 0);
        $verifiedAmount = (int) (data_get($json, 'amount') ?? data_get($json, 'data.amount') ?? 0);

        if (! $response->successful() || ! in_array($status, [100, 101], true)) {
            $this->markGatewayFailed($payment, [
                'stage' => 'verify',
                'status' => $status,
                'response' => $json,
            ]);

            return [
                'success' => false,
                'payment' => $payment->fresh(),
                'message' => 'تایید پرداخت توسط آیدی‌پی ناموفق بود.',
            ];
        }

        if ($verifiedAmount > 0 && $expectedRial > 0 && $verifiedAmount !== $expectedRial) {
            $this->markGatewayFailed($payment, [
                'stage' => 'verify',
                'error' => 'amount_mismatch',
                'expected' => $expectedRial,
                'received' => $verifiedAmount,
            ]);

            return [
                'success' => false,
                'payment' => $payment->fresh(),
                'message' => 'مبلغ تاییدشده توسط درگاه با مبلغ فاکتور مطابقت ندارد.',
            ];
        }

        return $this->finalizeGatewayPayment($payment, [
            'authority' => $id,
            'track_id' => (string) (data_get($json, 'track_id') ?? data_get($json, 'data.track_id') ?? ''),
            'card_no' => data_get($json, 'card_no') ?? data_get($json, 'data.card_no'),
            'status' => $status,
            'amount_rial' => $verifiedAmount ?: $expectedRial,
        ]);
    }

    /**
     * @param  array<string, mixed>  $gatewayData
     * @return array{success: bool, already_verified: bool, message: string, payment?: Payment}
     */
    private function finalizeGatewayPayment(Payment $payment, array $gatewayData): array
    {
        return DB::transaction(function () use ($payment, $gatewayData): array {
            $lockedPayment = Payment::whereKey($payment->id)->lockForUpdate()->firstOrFail();

            if ($lockedPayment->status === 'completed') {
                return [
                    'success' => true,
                    'already_verified' => true,
                    'payment' => $lockedPayment,
                    'message' => 'این پرداخت قبلاً تایید و ثبت شده است.',
                ];
            }

            if ($lockedPayment->status !== 'pending') {
                throw ValidationException::withMessages([
                    'payment' => ['وضعیت این تراکنش برای تایید معتبر نیست.'],
                ]);
            }

            $lockedInvoice = Invoice::whereKey($lockedPayment->invoice_id)->lockForUpdate()->firstOrFail();

            if (in_array($lockedInvoice->status, ['cancelled', 'refunded'], true)) {
                $this->markGatewayFailed($lockedPayment, array_merge($gatewayData, ['error' => 'invoice_cancelled']));

                throw ValidationException::withMessages([
                    'invoice' => ['فاکتور مربوط به این تراکنش لغو شده است.'],
                ]);
            }

            $contact = Contact::whereKey($lockedInvoice->contact_id)->lockForUpdate()->firstOrFail();
            $amountMinor = Money::toMinor($lockedPayment->amount);
            $totalMinor = Money::toMinor($lockedInvoice->total_amount);
            $paidMinor = Money::toMinor($lockedInvoice->paid_amount);
            $remainingMinor = max(0, $totalMinor - $paidMinor);

            if ($amountMinor <= 0 || $amountMinor > $remainingMinor) {
                $this->markGatewayFailed($lockedPayment, array_merge($gatewayData, ['error' => 'overpayment_or_invalid']));

                throw ValidationException::withMessages([
                    'amount' => ['مبلغ تراکنش با مانده فاکتور مطابقت ندارد یا فاکتور قبلاً تسویه شده است.'],
                ]);
            }

            $lockedPayment->update([
                'status' => 'completed',
                'paid_at' => now(),
                'gateway_response' => array_merge((array) ($lockedPayment->gateway_response ?? []), $gatewayData, ['verified' => true]),
            ]);

            $this->applyPaymentEffects($lockedInvoice, $contact, $lockedPayment, $amountMinor, 'gateway', null);

            return [
                'success' => true,
                'already_verified' => false,
                'payment' => $lockedPayment->fresh(),
                'message' => 'پرداخت آنلاین با موفقیت تایید و ثبت شد.',
            ];
        });
    }

    private function applyPaymentEffects(
        Invoice $lockedInvoice,
        Contact $lockedContact,
        Payment $payment,
        int $amountMinor,
        string $method,
        ?int $userId
    ): void {
        $totalMinor = Money::toMinor($lockedInvoice->total_amount);
        $paidMinor = Money::toMinor($lockedInvoice->paid_amount);
        $newPaidMinor = $paidMinor + $amountMinor;
        $newRemainingMinor = max(0, $totalMinor - $newPaidMinor);
        $newStatus = $newRemainingMinor === 0 ? 'paid' : 'partial';

        $lockedInvoice->update([
            'paid_amount' => Money::format($newPaidMinor),
            'remaining_amount' => Money::format($newRemainingMinor),
            'status' => $newStatus,
            'paid_at' => $newStatus === 'paid' ? ($lockedInvoice->paid_at ?? now()) : $lockedInvoice->paid_at,
            'is_locked' => $newStatus === 'paid' ? true : (bool) $lockedInvoice->is_locked,
        ]);

        $newDebtMinor = max(0, Money::toMinor($lockedContact->total_debt) - $amountMinor);
        $lockedContact->update(['total_debt' => Money::format($newDebtMinor)]);

        AccountingLog::create([
            'branch_id' => $lockedInvoice->branch_id,
            'reference_type' => 'payment',
            'reference_id' => $payment->id,
            'contact_id' => $lockedContact->id,
            'debit' => '0.00',
            'credit' => Money::format($amountMinor),
            'balance_after' => Money::format($newDebtMinor),
            'description' => "دریافت وجه فاکتور {$lockedInvoice->invoice_number} (روش: {$method})",
            'created_by' => $userId,
            'created_at' => now(),
        ]);

        app(LedgerService::class)->postPaymentReceived($payment, $lockedInvoice, $userId);

        // Loyalty club: 1 point per 10,000 currency units of confirmed payments.
        // Amounts are stored in minor units (1/100), so 10,000 units = 1,000,000 minor.
        $points = intdiv($amountMinor, 1000000);
        if ($points > 0) {
            app(LoyaltyService::class)->award(
                $lockedContact,
                $points,
                'امتیاز پرداخت فاکتور '.$lockedInvoice->invoice_number,
                $userId,
                'payment',
                $payment->id
            );
        }
    }

    private function toGatewayRial(int $amountMinor, string $currency): int
    {
        // Minor units are 1/100 of the currency unit. Iranian gateways accept whole Rials.
        return strtoupper($currency) === 'IRR'
            ? intdiv($amountMinor, 100)
            : intdiv($amountMinor, 10); // IRT (Toman) -> Rial
    }

    /**
     * @param  array<string, mixed>  $config
     */
    private function callbackUrl(string $gateway, array $config): string
    {
        $configured = trim((string) ($config['callback_url'] ?? ''));

        return $configured !== ''
            ? $configured
            : url("/api/v1/payments/gateway/{$gateway}/callback");
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function markGatewayFailed(Payment $payment, array $data): void
    {
        $payment->update([
            'status' => 'failed',
            'gateway_response' => array_merge((array) ($payment->gateway_response ?? []), $data, ['verified' => false]),
        ]);
    }
}
