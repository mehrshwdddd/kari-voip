<?php

namespace App\Services\Telephony;

use App\Models\Call;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

/**
 * Call quality scoring. When an external LLM/ASR endpoint is configured
 * (services.ai_qa.endpoint + api_key), the score comes from that service and
 * any failure is reported as an error (no fake success). Without configuration
 * a transparent local heuristic is used and marked with engine=heuristic_local.
 */
final class CallQaService
{
    /**
     * @return array{score: int, criteria: array<string, mixed>, summary: string, engine: string}
     */
    public function score(Call $call, ?string $transcript = null): array
    {
        $endpoint = trim((string) config('services.ai_qa.endpoint', ''));
        $apiKey = trim((string) config('services.ai_qa.api_key', ''));

        if ($endpoint !== '' && $apiKey !== '') {
            $rawDirection = $call->getAttribute('direction');
            $direction = $rawDirection instanceof \BackedEnum ? $rawDirection->value : (string) ($rawDirection ?? '');

            try {
                $response = Http::withToken($apiKey)
                    ->acceptJson()
                    ->timeout(20)
                    ->post($endpoint, [
                        'call' => [
                            'id' => $call->id,
                            'direction' => $direction,
                            'duration_seconds' => $call->duration_seconds,
                            'disposition' => $call->disposition,
                            'disposition_note' => $call->disposition_note,
                        ],
                        'transcript' => $transcript,
                    ]);
            } catch (Throwable $e) {
                throw new RuntimeException('سرویس تحلیل تماس در دسترس نیست: '.$e->getMessage());
            }

            if (! $response->successful()) {
                throw new RuntimeException('سرویس تحلیل تماس پاسخ نامعتبر برگرداند (HTTP '.$response->status().').');
            }

            $json = $response->json();
            $score = is_array($json) ? filter_var($json['score'] ?? null, FILTER_VALIDATE_INT, [
                'options' => ['min_range' => 0, 'max_range' => 100],
            ]) : false;

            if ($score === false) {
                throw new RuntimeException('امتیاز بازگشتی سرویس تحلیل تماس نامعتبر است.');
            }

            return [
                'score' => (int) $score,
                'criteria' => is_array($json['criteria'] ?? null) ? $json['criteria'] : [],
                'summary' => mb_substr((string) ($json['summary'] ?? ''), 0, 2000),
                'engine' => mb_substr((string) ($json['engine'] ?? 'llm_external'), 0, 32),
            ];
        }

        return $this->heuristicScore($call);
    }

    /**
     * @return array{score: int, criteria: array<string, mixed>, summary: string, engine: string}
     */
    private function heuristicScore(Call $call): array
    {
        $duration = (int) ($call->duration_seconds ?? 0);
        $criteria = [
            'duration_ok' => $duration >= 60 && $duration <= 3600,
            'disposition_recorded' => ! empty($call->disposition),
            'note_documented' => ! empty($call->disposition_note),
            'contact_linked' => ! empty($call->contact_id),
        ];

        $score = 40;
        foreach ($criteria as $passed) {
            $score += $passed ? 15 : 0;
        }
        $score = min(100, $score);

        return [
            'score' => $score,
            'criteria' => $criteria,
            'summary' => 'امتیازدهی محلی بر اساس مدت مکالمه، ثبت نتیجه و یادداشت تماس.',
            'engine' => 'heuristic_local',
        ];
    }
}
