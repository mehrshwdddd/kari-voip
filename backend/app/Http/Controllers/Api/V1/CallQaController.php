<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Call;
use App\Models\CallQaScore;
use App\Services\Telephony\CallQaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

final class CallQaController extends Controller
{
    public function __construct(
        private readonly CallQaService $qa
    ) {}

    public function index(Request $request, Call $call): JsonResponse
    {
        $this->authorize('view', $call);

        return response()->json([
            'data' => CallQaScore::where('call_id', $call->id)->latest('id')->get(),
        ]);
    }

    public function store(Request $request, Call $call): JsonResponse
    {
        $this->authorize('view', $call);

        $user = $request->user();
        abort_unless(
            $user && ($user->hasRole('owner') || $user->hasRole('branch_manager') || $user->can('view-reports')),
            403,
            'شما مجوز ارزیابی کیفیت تماس را ندارید.'
        );

        $validated = $request->validate([
            'transcript' => ['nullable', 'string', 'max:20000'],
        ]);

        try {
            $result = $this->qa->score($call, $validated['transcript'] ?? null);
        } catch (RuntimeException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 502);
        }

        $score = CallQaScore::create([
            'call_id' => $call->id,
            'scored_by' => $user->id,
            'engine' => $result['engine'],
            'score' => $result['score'],
            'criteria' => $result['criteria'],
            'summary' => $result['summary'],
            'created_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'ارزیابی کیفیت تماس ثبت شد.',
            'data' => $score,
        ], 201);
    }
}
