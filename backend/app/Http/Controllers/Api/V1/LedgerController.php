<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\JournalEntry;
use App\Services\Accounting\LedgerService;
use App\Services\Billing\Money;
use App\Support\DataScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class LedgerController extends Controller
{
    public function __construct(
        private readonly LedgerService $ledger
    ) {}

    public function accounts(Request $request): JsonResponse
    {
        $this->authorizeView($request);

        return response()->json([
            'data' => array_values($this->ledger->ensureDefaultAccounts()),
        ]);
    }

    public function trialBalance(Request $request): JsonResponse
    {
        $this->authorizeView($request);

        $validated = $request->validate([
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
        ]);

        $user = $request->user();
        $branchId = isset($validated['branch_id']) ? (int) $validated['branch_id'] : null;
        if (! DataScope::hasExplicitAllScope($user, 'invoices')) {
            if ($user->branch_id === null) {
                abort(403, 'شما به اطلاعات دفتر کل دسترسی ندارید.');
            }
            $branchId = (int) $user->branch_id;
        }

        return response()->json($this->ledger->trialBalance(
            $branchId,
            $validated['from'] ?? null,
            $validated['to'] ?? null
        ));
    }

    public function entries(Request $request): JsonResponse
    {
        $this->authorizeView($request);

        $query = JournalEntry::with(['lines.account', 'creator:id,name'])->latest('id');
        DataScope::constrainQuery($query, $request->user(), 'invoices');

        if ($request->filled('reference_type')) {
            $query->where('reference_type', $request->string('reference_type'));
        }
        if ($request->filled('reference_id')) {
            $query->where('reference_id', $request->integer('reference_id'));
        }
        if ($request->filled('account_id')) {
            $accountId = $request->integer('account_id');
            $query->whereHas('lines', fn ($q) => $q->where('account_id', $accountId));
        }
        if ($request->filled('from')) {
            $query->whereDate('entry_date', '>=', $request->string('from'));
        }
        if ($request->filled('to')) {
            $query->whereDate('entry_date', '<=', $request->string('to'));
        }

        return response()->json($query->paginate($request->integer('per_page', 25)));
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()?->can('manage-treasury'), 403, 'شما مجوز ثبت سند حسابداری را ندارید.');

        $validated = $request->validate([
            'description' => ['required', 'string', 'max:255'],
            'entry_date' => ['nullable', 'date'],
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'lines' => ['required', 'array', 'min:2'],
            'lines.*.account_id' => ['nullable', 'integer', 'exists:ledger_accounts,id'],
            'lines.*.code' => ['nullable', 'string', 'max:32'],
            'lines.*.debit' => ['nullable', 'numeric', 'min:0'],
            'lines.*.credit' => ['nullable', 'numeric', 'min:0'],
            'lines.*.contact_id' => ['nullable', 'integer', 'exists:contacts,id'],
            'lines.*.description' => ['nullable', 'string', 'max:255'],
        ]);

        $lines = array_map(fn (array $line): array => [
            'account_id' => $line['account_id'] ?? null,
            'code' => $line['code'] ?? null,
            'debit' => Money::toMinor($line['debit'] ?? 0),
            'credit' => Money::toMinor($line['credit'] ?? 0),
            'contact_id' => $line['contact_id'] ?? null,
            'description' => $line['description'] ?? null,
        ], $validated['lines']);

        $entry = $this->ledger->post($validated['description'], $lines, [
            'branch_id' => DataScope::enforceBranchInput($request->user(), $validated['branch_id'] ?? $request->user()->branch_id, 'invoices'),
            'entry_date' => $validated['entry_date'] ?? now()->toDateString(),
            'reference_type' => 'manual',
            'created_by' => $request->user()->id,
        ]);

        return response()->json([
            'message' => "سند حسابداری {$entry->entry_number} با موفقیت ثبت شد.",
            'data' => $entry,
        ], 201);
    }

    public function reverse(Request $request, JournalEntry $entry): JsonResponse
    {
        abort_unless($request->user()?->can('manage-treasury'), 403, 'شما مجوز برگشت سند حسابداری را ندارید.');

        DataScope::requireBranch($request->user(), $entry->branch_id, 'invoices', 'شما به سند این شعبه دسترسی ندارید.');

        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $reversal = $this->ledger->reverse(
            $entry,
            $validated['reason'] ?? 'اصلاح سند',
            $request->user()->id
        );

        return response()->json([
            'message' => "سند برگشتی {$reversal->entry_number} با موفقیت ثبت شد.",
            'data' => $reversal,
        ], 201);
    }

    private function authorizeView(Request $request): void
    {
        abort_unless(
            $request->user()?->can('invoices.view') || $request->user()?->can('view-reports'),
            403,
            'شما مجوز مشاهده دفتر کل حسابداری را ندارید.'
        );
    }
}
