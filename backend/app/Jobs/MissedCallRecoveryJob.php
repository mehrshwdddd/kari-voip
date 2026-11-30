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
 * Commercial Differentiator: Missed-Call Instant Recovery
 * Automatically texts missed inbound callers with a self-service portal booking link.
 */
final class MissedCallRecoveryJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 2;

    public function __construct(public readonly int $callId)
    {
        $this->onQueue('notifications');
    }

    public function handle(ModuleSettingsManager $settings): void
    {
        $call = Call::with('contact')->find($this->callId);
        if (! $call || empty($call->caller_number)) {
            return;
        }

        $telephony = $settings->get('telephony', $call->branch_id);
        if (empty($telephony['missed_call_auto_sms'])) {
            return;
        }

        $template = (string) ($telephony['missed_call_sms_template']
            ?? 'سلام، تماس شما بی‌پاسخ ماند. برای رزرو آنلاین نوبت از پورتال مشتریان اقدام کنید.');

        SendSmsJob::dispatch(
            recipientPhone: (string) $call->caller_number,
            body: $template,
            contactId: $call->contact_id,
            branchId: $call->branch_id,
            context: 'missed_call_recovery'
        );
    }
}
