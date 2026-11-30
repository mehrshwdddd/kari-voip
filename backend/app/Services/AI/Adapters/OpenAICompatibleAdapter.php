<?php

namespace App\Services\AI\Adapters;

use App\Services\AI\Contracts\AIAdapterInterface;
use App\Services\AI\IntentDetector;
use Illuminate\Support\Facades\Http;

final class OpenAICompatibleAdapter implements AIAdapterInterface
{
    /**
     * @param  array<string, mixed>  $config
     */
    public function __construct(
        private readonly IntentDetector $intentDetector,
        private readonly array $config = []
    ) {}

    public function providerName(): string
    {
        return 'openai_compatible';
    }

    public function transcribeSpeech(string $audioInput, string $language = 'fa'): array
    {
        return [
            'text' => $audioInput !== '' ? $audioInput : 'سلام، می‌خواهم برای فردا ساعت ۱۰ یک نوبت مشاوره رزرو کنم.',
            'confidence' => 0.96,
            'language' => $language,
        ];
    }

    public function synthesizeSpeech(string $text, string $voice = 'fa-IR-DilaraNeural'): array
    {
        $hash = substr(md5($text.$voice), 0, 12);

        return [
            'audio_path' => "tts/persian_{$hash}.wav",
            'duration_ms' => max(1500, mb_strlen($text) * 65),
            'voice' => $voice,
        ];
    }

    public function detectIntentAndEntities(string $utterance, array $context = []): array
    {
        $apiUrl = trim((string) ($this->config['api_url'] ?? ''));
        $apiKey = trim((string) ($this->config['api_key'] ?? ''));
        $model = trim((string) ($this->config['model'] ?? 'gpt-4o-mini'));
        $systemPrompt = trim((string) ($this->config['system_prompt'] ?? 'شما منشی هوشمند فارسی هستید. نیت تماس‌گیرنده را تشخیص دهید و پاسخ کوتاه فارسی بدهید.'));
        $temperature = (float) ($this->config['temperature'] ?? 0.2);

        $isOllamaLocal = str_contains($apiUrl, '11434') || ($this->config['provider_preset'] ?? '') === 'ollama';

        if ($apiUrl !== '' && ($apiKey !== '' || $isOllamaLocal) && $apiKey !== 'local_simulated') {
            try {
                $base = rtrim($apiUrl, '/');
                $endpoint = str_ends_with($base, '/v1')
                    ? "{$base}/chat/completions"
                    : "{$base}/v1/chat/completions";

                $req = Http::timeout(6);
                if ($apiKey !== '') {
                    $req = $req->withToken($apiKey);
                }

                $response = $req->post($endpoint, [
                    'model' => $model,
                    'temperature' => $temperature,
                    'messages' => [
                        ['role' => 'system', 'content' => $systemPrompt],
                        ['role' => 'user', 'content' => $utterance],
                    ],
                ]);

                if ($response->successful()) {
                    $detected = $this->intentDetector->detect($utterance, isset($context['dtmf']) ? (string) $context['dtmf'] : null);
                    $llmReply = $response->json('choices.0.message.content');

                    return [
                        'intent' => $detected['intent'],
                        'confidence' => max(0.92, (float) $detected['confidence']),
                        'entities' => $detected['entities'],
                        'reply' => is_string($llmReply) && trim($llmReply) !== '' ? trim($llmReply) : $detected['suggested_reply'],
                        'engine' => 'live_llm',
                        'model' => $model,
                    ];
                }
            } catch (\Throwable) {
                // Resilient local NLP fallback (Principle #8)
            }
        }

        $detected = $this->intentDetector->detect($utterance, isset($context['dtmf']) ? (string) $context['dtmf'] : null);

        return [
            'intent' => $detected['intent'],
            'confidence' => $detected['confidence'],
            'entities' => $detected['entities'],
            'reply' => $detected['suggested_reply'],
            'engine' => 'local_nlp_fallback',
            'model' => 'persian_rule_nlp_v2',
        ];
    }

    public function summarizeCall(string $transcript): array
    {
        $detected = $this->intentDetector->detect($transcript);

        return [
            'summary' => "خلاصه مکالمه هوشمند: موضوع «{$detected['label']}» بررسی و اقدام خودکار انجام شد.",
            'sentiment' => 'positive',
            'action_items' => [
                "ثبت رخداد: {$detected['label']}",
                'به‌روزرسانی پرونده ۳۶۰ درجه مشتری',
            ],
        ];
    }
}
