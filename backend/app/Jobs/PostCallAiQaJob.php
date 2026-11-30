<?php

namespace App\Jobs;

use App\Models\Call;
use App\Services\ModuleSettingsManager;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

/**
 * Post-Call AI Quality Assurance & Sentiment Scoring Job.
 * Evaluates completed calls and stores `ai_qa_score` (0-100) and `sentiment`.
 */
final class PostCallAiQaJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 2;

    public function __construct(public readonly int $callId)
    {
        $this->onQueue('ai');
    }

    public function handle(ModuleSettingsManager $settings): void
    {
        $call = Call::find($this->callId);
        if (! $call) {
            return;
        }

        $telephony = $settings->get('telephony', $call->branch_id);
        if (empty($telephony['ai_qa_auto_score'])) {
            return;
        }

        // Deterministic baseline QA heuristic (upgradable to LLM transcript analysis when transcript exists)
        $duration = (int) ($call->duration_seconds ?? 0);
        $score = match (true) {
            $duration >= 180 => 92,
            $duration >= 60 => 86,
            $duration >= 15 => 78,
            default => 65,
        };

        $sentiment = $score >= 85 ? 'positive' : ($score >= 70 ? 'neutral' : 'attention_needed');

        $call->forceFill([
            'ai_qa_score' => $score,
            'sentiment' => $sentiment,
        ])->save();
    }
}
