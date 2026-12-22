<?php

namespace App\Jobs;

use App\Services\Messaging\SmsManager;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use RuntimeException;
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

    public function handle(SmsManager $smsManager): void
    {
        try {
            $automated = in_array($this->context, ['workflow', 'reminder', 'appointment', 'appointment_reminder', 'campaign', 'dunning', 'engagement', 'pattern', 'broadcast'], true);

            $log = $smsManager->sendSms(
                $this->recipientPhone,
                $this->body,
                $this->contactId,
                null,
                ['reference_type' => $this->context, 'automated' => $automated]
            );

            if ($log->status !== 'sent') {
                throw new RuntimeException('SMS provider rejected the message (status: '.$log->status.').');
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
