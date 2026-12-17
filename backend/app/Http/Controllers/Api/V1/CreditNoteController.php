<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\CreditNote;
use App\Models\Invoice;
use App\Services\Billing\CreditNoteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CreditNoteController extends Controller
{
    public function __construct(
        private readonly CreditNoteService $creditNoteService
    ) {}

    public function index(Request $request, ?Invoice $invoice = null): JsonResponse
    {
        $user = $request->user();
        abort_unless($user?->can('invoices.view'), 403, 'شما مجوز مشاهده اعتبارنامه‌ها را ندارید.');

        $query = CreditNote::with([
            'invoice:id,invoice_number,total_amount,paid_amount,remaining_amount,branch_id',
            'contact:id,first_name,last_name,phone_primary,credit_balance',
            'creator:id,name',
        ])->latest('created_at');

        if ($invoice) {
            $query->where('invoice_id', $invoice->id);
        } elseif ($request->filled('invoice_id')) {
            $query->where('invoice_id', $request->integer('invoice_id'));
        }
        if ($request->filled('contact_id')) {
            $query->where('contact_id', $request->integer('contact_id'));
        }

        if ($user->branch_id && ! $user->hasRole('owner')) {
            $branchId = $user->branch_id;
            $query->whereHas('invoice', fn ($q) => $q->where('branch_id', $branchId)->orWhereNull('branch_id'));
        }

        return response()->json($query->paginate($request->integer('per_page', 25)));
    }

    public function store(Request $request, Invoice $invoice): JsonResponse
    {
        $this->authorize('update', $invoice);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:1'],
            'reason' => ['nullable', 'string', 'max:255'],
            'refund_method' => ['nullable', 'string', 'in:wallet,cash'],
        ]);

        $creditNote = $this->creditNoteService->issue($invoice, $validated, $request->user()->id);

        return response()->json([
            'success' => true,
            'message' => "اعتبارنامه {$creditNote->credit_note_number} صادر و سند حسابداری آن ثبت شد.",
            'credit_note' => $creditNote,
            'invoice' => $invoice->fresh(),
            'contact' => $creditNote->contact,
        ], 201);
    }
}
