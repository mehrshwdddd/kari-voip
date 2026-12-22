<?php

namespace App\Services\Appointments;

use App\Models\Appointment;
use App\Models\AppointmentReminder;
use App\Services\Messaging\SmsManager;
use Illuminate\Support\Facades\DB;

final class ReminderScheduler
{
    public function __construct(
        private readonly SmsManager $smsManager
    ) {}

    /**
     * Schedule default 24h and 1h SMS reminders for a booked appointment.
     * Idempotent: rescheduling the same appointment will not duplicate reminders.
     */
    public function scheduleForAppointment(Appointment $appointment): void
    {
        $appointment->loadMissing(['contact', 'service', 'staff']);
        $contactName = $appointment->contact?->full_name ?: 'مشتری گرامی';
        $serviceName = $appointment->service?->name ?: 'خدمت';
        $timeStr = $appointment->starts_at->format('H:i');

        AppointmentReminder::firstOrCreate(
            [
                'appointment_id' => $appointment->id,
                'type' => '24h',
            ],
            [
                'channel' => 'sms',
                'scheduled_at' => $appointment->starts_at->copy()->subHours(24),
                'status' => 'pending',
                'message' => "{$contactName} عزیز، یادآوری نوبت {$serviceName} شما برای فردا ساعت {$timeStr}. کد نوبت: {$appointment->booking_number}",
            ]
        );

        AppointmentReminder::firstOrCreate(
            [
                'appointment_id' => $appointment->id,
                'type' => '1h',
            ],
            [
                'channel' => 'sms',
                'scheduled_at' => $appointment->starts_at->copy()->subHour(),
                'status' => 'pending',
                'message' => "{$contactName} عزیز، نوبت {$serviceName} شما ۱ ساعت دیگر (ساعت {$timeStr}) برگزار می‌شود.",
            ]
        );
    }

    /**
     * Process and send any due pending reminders with a row-level lock so concurrent
     * scheduler runs cannot send the same reminder twice.
     */
    public function dispatchDueReminders(): int
    {
        $dueIds = AppointmentReminder::query()
            ->where('status', 'pending')
            ->where('scheduled_at', '<=', now())
            ->orderBy('id')
            ->limit(50)
            ->pluck('id');

        $sentCount = 0;

        foreach ($dueIds as $reminderId) {
            $sent = DB::transaction(function () use ($reminderId): bool {
                $reminder = AppointmentReminder::whereKey($reminderId)->lockForUpdate()->first();
                if (! $reminder || $reminder->status !== 'pending') {
                    return false;
                }

                $reminder->load('appointment.contact');
                $contact = $reminder->appointment?->contact;
                if (! $contact || empty($contact->phone_primary)) {
                    $reminder->update(['status' => 'failed']);

                    return false;
                }

                $log = $this->smsManager->sendSms(
                    $contact->phone_primary,
                    (string) $reminder->message,
                    $contact->id,
                    null,
                    [
                        'reference_type' => 'appointment_reminder',
                        'reference_id' => $reminder->appointment_id,
                        'automated' => true,
                    ]
                );

                $reminder->update([
                    'status' => $log->status === 'sent' ? 'sent' : ($log->status === 'blocked' ? 'cancelled' : 'failed'),
                    'sent_at' => now(),
                ]);

                if ($log->status === 'sent') {
                    $reminder->appointment?->update(['reminder_sent_at' => now()]);

                    return true;
                }

                return false;
            });

            if ($sent) {
                $sentCount++;
            }
        }

        return $sentCount;
    }
}
