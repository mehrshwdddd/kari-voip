<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\LoyaltyTransaction;
use App\Services\CRM\LoyaltyService;
use App\Support\DataScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class LoyaltyController extends Controller
{
    public function __construct(
        private readonly LoyaltyService $loyalty
    ) {}

    public function history(Request $request, Contact $contact): JsonResponse
    {
        $this->authorize('view', $contact);

        $transactions = LoyaltyTransaction::where('contact_id', $contact->id)
            ->latest('id')
            ->limit(100)
            ->get();

        return response()->json([
            'points_balance' => (int) $contact->loyalty_points,
            'data' => $transactions,
        ]);
    }

    public function earn(Request $request, Contact $contact): JsonResponse
    {
        $this->authorizeLoyaltyManage($request, $contact);

        $validated = $request->validate([
            'points' => ['required', 'integer', 'min:1', 'max:1000000'],
            'reason' => ['required', 'string', 'max:200'],
        ]);

        $tx = $this->loyalty->award($contact, (int) $validated['points'], $validated['reason'], $request->user()->id);

        return response()->json([
            'success' => true,
            'message' => 'امتیاز باشگاه مشتریان ثبت شد.',
            'points_balance' => (int) $contact->fresh()->loyalty_points,
            'data' => $tx,
        ], 201);
    }

    public function redeem(Request $request, Contact $contact): JsonResponse
    {
        $this->authorizeLoyaltyManage($request, $contact);

        $validated = $request->validate([
            'points' => ['required', 'integer', 'min:1', 'max:1000000'],
            'reason' => ['nullable', 'string', 'max:200'],
        ]);

        $tx = $this->loyalty->redeem($contact, (int) $validated['points'], $validated['reason'] ?? 'استفاده از امتیاز', $request->user()->id);

        return response()->json([
            'success' => true,
            'message' => 'امتیاز مشتری با موفقیت استفاده شد.',
            'points_balance' => (int) $contact->fresh()->loyalty_points,
            'data' => $tx,
        ]);
    }

    private function authorizeLoyaltyManage(Request $request, Contact $contact): void
    {
        $user = $request->user();
        abort_unless($user && $user->can('update', $contact), 403, 'شما مجوز مدیریت امتیاز این مشتری را ندارید.');
        DataScope::requireBranch($user, $contact->branch_id, 'contacts', 'شما به اطلاعات این مشتری دسترسی ندارید.');
    }
}
