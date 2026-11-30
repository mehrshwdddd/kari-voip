<?php

namespace App\Jobs;

use App\Models\Appointment;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

final class SendAppointmentReminderJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 2;

    public function __construct(public readonly int $appointmentId)
    {
        $this->onQueue('notifications');
    }

    public function handle(): void
    {
        $appointment = Appointment::with(['contact', 'service'])->find($this->appointmentId);
        if (! $appointment || ! $appointment->contact || empty($appointment->contact->phone_primary)) {
            return;
        }

        if (in_array($appointment->status, ['cancelled', 'completed'], true)) {
            return;
        }

        $serviceName = $appointment->service?->name ?? 'نوبت ثبت‌شده';
        $timeLabel = $appointment->starts_at?->format('Y/m/d H:i') ?? '';
        $body = "یادآوری نوبت: {$serviceName} در تاریخ {$timeLabel}. در صورت نیاز به تغییر زمان با ما تماس بگیرید.";

        SendSmsJob::dispatch(
            recipientPhone: (string) $appointment->contact->phone_primary,
            body: $body,
            contactId: $appointment->contact_id,
            branchId: $appointment->branch_id,
            context: 'appointment_reminder'
        );
    }
}
