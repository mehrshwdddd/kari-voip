<?php

namespace App\Jobs;

use App\Models\Message;
use App\Services\Messaging\SmsService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Throwable;

final class SendSmsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    /** @var array<int, int> */
    public array $backoff = [15, 60, 180];

    public function __construct(
        public readonly string $recipientPhone,
        public readonly string $body,
        public readonly ?int $contactId = null,
        public readonly ?int $branchId = null,
        public readonly ?int $userId = null,
        public readonly string $context = 'general',
    ) {
        $this->onQueue('notifications');
    }

    public function handle(SmsService $smsService): void
    {
        try {
            $result = $smsService->send($this->recipientPhone, $this->body);

            if (class_exists(Message::class)) {
                Message::create([
                    'branch_id' => $this->branchId,
                    'contact_id' => $this->contactId,
                    'channel' => 'sms',
                    'direction' => 'outbound',
                    'recipient' => $this->recipientPhone,
                    'body' => $this->body,
                    'status' => ($result['success'] ?? false) ? 'sent' : 'failed',
                    'provider_message_id' => $result['message_id'] ?? null,
                    'sent_by' => $this->userId,
                    'sent_at' => now(),
                ]);
            }
        } catch (Throwable $e) {
            Log::warning('SendSmsJob failed', [
                'phone' => $this->recipientPhone,
                'context' => $this->context,
                'error' => $e->getMessage(),
            ]);

            throw $e;
        }
    }
}
