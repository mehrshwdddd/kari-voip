<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AccountingLog;
use App\Models\Appointment;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\Payment;
use App\Services\Accounting\LedgerService;
use App\Services\Billing\InvoiceService;
use App\Services\Billing\Money;
use App\Services\Billing\PaymentService;
use App\Services\Messaging\SmsManager;
use App\Support\DataScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

final class InvoiceController extends Controller
{
    public function __construct(
        private readonly InvoiceService $invoiceService,
        private readonly PaymentService $paymentService,
        private readonly SmsManager $smsManager
    ) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Invoice::class);

        $user = $request->user();
        $query = Invoice::with([
            'contact:id,first_name,last_name,phone_primary,credit_balance,total_debt',
            'branch:id,name',
            'items',
            'payments',
        ]);

        DataScope::constrainQuery($query, $user, 'invoices');

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('contact_id')) {
            $query->where('contact_id', $request->integer('contact_id'));
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('invoice_number', 'like', "%{$search}%")
                    ->orWhereHas('contact', function ($cq) use ($search) {
                        $cq->where('first_name', 'like', "%{$search}%")
                            ->orWhere('last_name', 'like', "%{$search}%")
                            ->orWhere('phone_primary', 'like', "%{$search}%");
                    });
            });
        }

        $invoices = $query->latest()->paginate($request->integer('per_page', 20));

        return response()->json($invoices);
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorize('create', Invoice::class);

        $validated = $request->validate([
            'contact_id' => ['required', 'exists:contacts,id'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'type' => ['nullable', 'string', 'in:service,product,campaign,subscription,custom'],
            'issue_date' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
            'appointment_id' => ['nullable', 'exists:appointments,id'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.name' => ['required', 'string', 'max:255'],
            'items.*.description' => ['nullable', 'string'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.01'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'items.*.discount_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'items.*.discount_amount' => ['nullable', 'numeric', 'min:0'],
            'items.*.tax_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'items.*.service_id' => ['nullable', 'exists:services,id'],
        ]);

        $user = $request->user();
        $contact = Contact::findOrFail($validated['contact_id']);
        DataScope::requireBranch($user, $contact->branch_id, 'contacts', 'شما به اطلاعات این مشتری دسترسی ندارید.');

        if (! empty($validated['appointment_id'])) {
            $appointment = Appointment::findOrFail($validated['appointment_id']);
            if ((int) $appointment->contact_id !== (int) $contact->id) {
                abort(422, 'نوبت انتخاب‌شده متعلق به این مشتری نیست.');
            }
            DataScope::requireBranch($user, $appointment->branch_id, 'appointments', 'شما به این نوبت دسترسی ندارید.');
        }

        $validated['branch_id'] = DataScope::enforceBranchInput(
            $user,
            $validated['branch_id'] ?? $contact->branch_id,
            'invoices'
        );

        $invoice = $this->invoiceService->createInvoice($validated, $user->id);

        return response()->json([
            'success' => true,
            'message' => "فاکتور شماره {$invoice->invoice_number} با موفقیت صادر و در دفتر روزنامه ثبت شد.",
            'invoice' => $invoice,
        ], 201);
    }

    public function show(Invoice $invoice): JsonResponse
    {
        $this->authorize('view', $invoice);

        return response()->json([
            'invoice' => $invoice->load(['contact', 'branch', 'items', 'payments.cheque', 'creator:id,name']),
        ]);
    }

    public function update(Request $request, Invoice $invoice): JsonResponse
    {
        $this->authorize('update', $invoice);

        $validated = $request->validate([
            'status' => ['sometimes', 'string', 'in:draft,sent,partial,paid,overdue,cancelled,refunded'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        if (($validated['status'] ?? null) === 'cancelled') {
            $invoice = $this->invoiceService->cancelInvoice(
                $invoice,
                $request->user()->id,
                isset($validated['notes']) ? (string) $validated['notes'] : null
            );

            return response()->json([
                'success' => true,
                'message' => 'فاکتور لغو و سند برگشتی در دفتر روزنامه ثبت شد.',
                'invoice' => $invoice,
            ]);
        }

        if ($invoice->status === 'cancelled') {
            return response()->json([
                'success' => false,
                'message' => 'فاکتور لغوشده قابل ویرایش نیست.',
            ], 422);
        }

        if ($invoice->is_locked && isset($validated['status']) && $validated['status'] !== $invoice->status) {
            return response()->json([
                'success' => false,
                'message' => 'فاکتور نهایی‌شده قفل است و وضعیت آن قابل تغییر نیست.',
            ], 422);
        }

        $invoice->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'فاکتور به‌روزرسانی شد.',
            'invoice' => $invoice->load(['contact', 'items', 'payments']),
        ]);
    }

    public function destroy(Request $request, Invoice $invoice): JsonResponse
    {
        $this->authorize('delete', $invoice);

        $cancelled = $this->invoiceService->cancelInvoice($invoice, $request->user()->id, 'لغو توسط کاربر');

        return response()->json([
            'success' => true,
            'message' => 'فاکتور لغو و سند برگشتی در دفتر روزنامه ثبت شد.',
            'invoice' => $cancelled,
        ]);
    }

    public function send(Invoice $invoice): JsonResponse
    {
        $this->authorize('update', $invoice);

        $invoice->loadMissing('contact');
        $contact = $invoice->contact;

        if ($contact && ! empty($contact->phone_primary)) {
            $amountFormatted = number_format((float) $invoice->total_amount);
            $body = "{$contact->full_name} گرامی، فاکتور شماره {$invoice->invoice_number} به مبلغ {$amountFormatted} تومان صادر شد.";

            $this->smsManager->sendSms(
                $contact->phone_primary,
                $body,
                $contact->id,
                null,
                ['reference_type' => 'invoice', 'reference_id' => $invoice->id]
            );
        }

        $invoice->update([
            'status' => $invoice->status === 'draft' ? 'sent' : $invoice->status,
            'sent_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'پیامک اطلاع‌رسانی فاکتور برای مشتری ارسال گردید.',
            'invoice' => $invoice,
        ]);
    }

    public function recordPayment(Request $request, Invoice $invoice): JsonResponse
    {
        $this->authorize('update', $invoice);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:1'],
            'method' => ['required', 'string', 'in:cash,card,transfer,cheque,credit,gateway'],
            'gateway_name' => ['nullable', 'string', 'max:50'],
            'gateway_ref' => ['nullable', 'string', 'max:100'],
            'cheque_number' => ['nullable', 'string', 'max:100'],
            'bank_name' => ['nullable', 'string', 'max:100'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        $payment = $this->paymentService->recordPayment($invoice, $validated, $request->user()->id);

        return response()->json([
            'success' => true,
            'message' => 'پرداخت با موفقیت ثبت و از مانده بدهی کسر شد.',
            'payment' => $payment,
            'invoice' => $invoice->fresh(['contact', 'items', 'payments']),
        ], 201);
    }

    public function receipt(Invoice $invoice): JsonResponse
    {
        $this->authorize('view', $invoice);

        return response()->json($this->invoiceService->getReceiptPrinterPayload($invoice));
    }

    public function pdf(Invoice $invoice): Response
    {
        $this->authorize('view', $invoice);

        $html = $this->invoiceService->generatePrintableHtml($invoice);

        return response($html, 200, [
            'Content-Type' => 'text/html; charset=UTF-8',
            'Content-Security-Policy' => "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function paymentLink(Request $request, Invoice $invoice): JsonResponse
    {
        $this->authorize('view', $invoice);

        $gateway = (string) $request->input('gateway', 'zarinpal');
        $link = $this->paymentService->createGatewayPaymentLink($invoice, $gateway);

        return response()->json([
            'success' => true,
            'message' => 'لینک پرداخت آنلاین درگاه زرین‌پال / آیدی‌پی ایجاد شد.',
            'payment_link' => $link,
        ]);
    }

    public function payments(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Invoice::class);

        $query = Payment::with(['invoice:id,invoice_number,total_amount', 'contact:id,first_name,last_name,phone_primary']);
        $user = $request->user();
        if (! DataScope::hasExplicitAllScope($user, 'invoices')) {
            if ($user->branch_id === null) {
                $query->whereRaw('1 = 0');
            } else {
                $query->whereHas('invoice', fn ($q) => $q->where('branch_id', $user->branch_id));
            }
        }

        $payments = $query->latest('paid_at')->paginate($request->integer('per_page', 30));

        return response()->json($payments);
    }

    public function accountingLogs(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Invoice::class);

        $query = AccountingLog::with(['contact:id,first_name,last_name,phone_primary', 'creator:id,name']);
        DataScope::constrainQuery($query, $request->user(), 'invoices');

        if ($request->filled('contact_id')) {
            $query->where('contact_id', $request->integer('contact_id'));
        }

        $logs = $query->latest('created_at')->paginate($request->integer('per_page', 30));

        return response()->json($logs);
    }

    public function topupWallet(Request $request, Contact $contact): JsonResponse
    {
        Gate::authorize('manage-treasury');
        DataScope::requireBranch($request->user(), $contact->branch_id, 'contacts', 'شما به کیف پول این مشتری دسترسی ندارید.');

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:1000'],
            'method' => ['nullable', 'string', 'in:card,cash,transfer,gateway'],
            'gateway_ref' => ['nullable', 'string', 'max:100', 'unique:payments,gateway_ref'],
            'description' => ['nullable', 'string', 'max:255'],
        ]);

        $amountMinor = Money::toMinor($validated['amount']);
        $method = (string) ($validated['method'] ?? 'cash');
        $description = $validated['description'] ?? 'افزایش اعتبار کیف پول مشتری';
        $userId = $request->user()->id;

        $payment = DB::transaction(function () use ($contact, $amountMinor, $validated, $method, $description, $userId): Payment {
            $locked = Contact::whereKey($contact->id)->lockForUpdate()->firstOrFail();
            $reference = $validated['gateway_ref'] ?? 'TOPUP-'.strtoupper((string) Str::uuid());

            $payment = Payment::create([
                'invoice_id' => null,
                'contact_id' => $locked->id,
                'amount' => Money::format($amountMinor),
                'method' => $method,
                'gateway_name' => $method === 'gateway' ? 'manual_gateway' : null,
                'gateway_ref' => $reference,
                'gateway_response' => ['source' => 'wallet_topup', 'verified' => true],
                'status' => 'completed',
                'paid_at' => now(),
                'notes' => $description,
                'processed_by' => $userId,
            ]);

            $newBalanceMinor = Money::toMinor($locked->credit_balance) + $amountMinor;
            $locked->update(['credit_balance' => Money::format($newBalanceMinor)]);

            AccountingLog::create([
                'branch_id' => $locked->branch_id,
                'reference_type' => 'wallet_topup',
                'reference_id' => $payment->id,
                'contact_id' => $locked->id,
                'debit' => '0.00',
                'credit' => Money::format($amountMinor),
                'balance_after' => Money::format($newBalanceMinor),
                'description' => $description,
                'created_by' => $userId,
                'created_at' => now(),
            ]);

            app(LedgerService::class)->postWalletTopup($locked, $amountMinor, $userId, $description);

            return $payment;
        });

        return response()->json([
            'success' => true,
            'message' => 'کیف پول مشتری با ثبت تراکنش مالی با موفقیت شارژ شد.',
            'payment' => $payment,
            'contact' => $contact->fresh(),
        ]);
    }
}
