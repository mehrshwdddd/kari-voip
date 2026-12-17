<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\NpsResponse;
use App\Services\Growth\PatientEngagementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class FeedbackController extends Controller
{
    public function __construct(
        private readonly PatientEngagementService $engagement
    ) {}

    public function show(string $token): JsonResponse
    {
        $survey = NpsResponse::with('contact:id,first_name,last_name')->where('token', $token)->first();
        if (! $survey) {
            return response()->json(['message' => 'لینک نظرسنجی معتبر نیست.'], 404);
        }

        $contact = $survey->contact;
        $contactName = $contact instanceof Contact
            ? trim($contact->first_name.' '.($contact->last_name ?? ''))
            : '';

        return response()->json([
            'survey' => [
                'token' => $survey->token,
                'status' => $survey->status,
                'score' => $survey->score,
                'comment' => $survey->comment,
                'contact_name' => $contactName,
            ],
        ]);
    }

    public function submit(Request $request, string $token): JsonResponse
    {
        $validated = $request->validate([
            'score' => ['required', 'integer', 'min:0', 'max:10'],
            'comment' => ['nullable', 'string', 'max:2000'],
        ]);

        $survey = $this->engagement->submitNps($token, (int) $validated['score'], $validated['comment'] ?? null);

        return response()->json([
            'success' => true,
            'message' => 'از ثبت نظر شما سپاسگزاریم.',
            'survey' => [
                'status' => $survey->status,
                'score' => $survey->score,
            ],
        ]);
    }

    public function summary(): JsonResponse
    {
        return response()->json([
            'nps' => $this->engagement->npsSummary(),
        ]);
    }
}
