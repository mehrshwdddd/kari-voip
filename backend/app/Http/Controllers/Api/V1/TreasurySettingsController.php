<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\BankAccount;
use App\Models\PosTerminal;
use App\Support\DataScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

final class TreasurySettingsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('manage-treasury');

        $user = $request->user();
        $accounts = DataScope::constrainQuery(BankAccount::with('branch:id,name'), $user, 'invoices')
            ->latest()
            ->get();
        $terminals = DataScope::constrainQuery(PosTerminal::with('branch:id,name'), $user, 'invoices')
            ->latest()
            ->get();

        return response()->json([
            'bank_accounts' => $accounts,
            'pos_terminals' => $terminals,
        ]);
    }

    public function storeBankAccount(Request $request): JsonResponse
    {
        Gate::authorize('manage-treasury');

        $validated = $request->validate([
            'branch_id' => ['nullable', 'exists:branches,id'],
            'bank_name' => ['required', 'string', 'max:100'],
            'owner_name' => ['required', 'string', 'max:120'],
            'account_number' => ['nullable', 'string', 'max:64'],
            'card_number' => ['nullable', 'string', 'max:32'],
            'sheba_number' => ['nullable', 'string', 'max:36'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $validated['branch_id'] = DataScope::enforceBranchInput($request->user(), $validated['branch_id'] ?? null, 'invoices');

        $account = BankAccount::create($validated);

        return response()->json([
            'message' => 'حساب بانکی با موفقیت ثبت شد.',
            'data' => $account,
        ], 201);
    }

    public function destroyBankAccount(Request $request, BankAccount $bankAccount): JsonResponse
    {
        Gate::authorize('manage-treasury');
        DataScope::requireBranch($request->user(), $bankAccount->branch_id, 'invoices');

        $bankAccount->delete();

        return response()->json(['message' => 'حساب بانکی حذف شد.']);
    }

    public function storePosTerminal(Request $request): JsonResponse
    {
        Gate::authorize('manage-treasury');

        $validated = $request->validate([
            'branch_id' => ['nullable', 'exists:branches,id'],
            'title' => ['required', 'string', 'max:120'],
            'bank_name' => ['nullable', 'string', 'max:100'],
            'terminal_id' => ['required', 'string', 'max:64'],
            'merchant_id' => ['nullable', 'string', 'max:64'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $validated['branch_id'] = DataScope::enforceBranchInput($request->user(), $validated['branch_id'] ?? null, 'invoices');

        $terminal = PosTerminal::create($validated);

        return response()->json([
            'message' => 'دستگاه کارتخوان (POS) با موفقیت ثبت شد.',
            'data' => $terminal,
        ], 201);
    }

    public function destroyPosTerminal(Request $request, PosTerminal $posTerminal): JsonResponse
    {
        Gate::authorize('manage-treasury');
        DataScope::requireBranch($request->user(), $posTerminal->branch_id, 'invoices');

        $posTerminal->delete();

        return response()->json(['message' => 'دستگاه کارتخوان حذف شد.']);
    }

    /**
     * Live preview of dynamic invoice / proforma numbering formula.
     */
    public function previewInvoiceNumber(Request $request): JsonResponse
    {
        Gate::authorize('manage-treasury');

        $prefix = (string) $request->input('prefix', 'INV-');
        $middle = (string) $request->input('middle', now()->format('Y'));
        $suffix = (string) $request->input('suffix', '');
        $padding = max(1, min(10, (int) $request->input('padding', 4)));
        $seq = str_pad('1', $padding, '0', STR_PAD_LEFT);

        return response()->json([
            'preview' => $prefix.($middle !== '' ? $middle.'-' : '').$seq.$suffix,
        ]);
    }
}
