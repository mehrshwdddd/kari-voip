<?php

namespace App\Jobs;

use App\Models\Webhook;
use App\Services\WebhookDispatcherService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\Attributes\Backoff;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Queue\Attributes\Tries;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use RuntimeException;

#[Queue('webhooks')]
#[Tries(5)]
#[Backoff([10, 60, 300, 900])]
final class DispatchWebhookJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * @param  array<string, mixed>  $payload
     */
    public function __construct(
        public readonly int $webhookId,
        public readonly string $eventType,
        public readonly array $payload,
    ) {}

    public function handle(WebhookDispatcherService $dispatcher): void
    {
        $webhook = Webhook::find($this->webhookId);

        if (! $webhook || ! $webhook->is_active) {
            return;
        }

        // Circuit breaker: skip if >= 5 consecutive failures in the last 10 minutes
        $recentFailures = $webhook->deliveries()
            ->where('created_at', '>=', now()->subMinutes(10))
            ->latest('id')
            ->limit(5)
            ->get();

        if ($recentFailures->count() === 5 && $recentFailures->every(fn ($d) => $d->failed_at !== null)) {
            Log::warning("Webhook circuit breaker open for webhook ID {$webhook->id}; skipping delivery.");

            return;
        }

        $attempt = method_exists($this, 'attempts') ? max(1, (int) $this->attempts()) : 1;
        $delivery = $dispatcher->sendDirectly($webhook, $this->eventType, $this->payload, $attempt);

        // Trigger queue retry with backoff on network failure or 5xx server error
        if ($delivery->failed_at !== null && ($delivery->response_status === null || $delivery->response_status >= 500)) {
            throw new RuntimeException(
                "Webhook delivery failed for webhook {$webhook->id} (HTTP ".($delivery->response_status ?? 'ERR').')'
            );
        }
    }
}
