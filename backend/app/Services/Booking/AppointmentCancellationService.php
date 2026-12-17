<?php

namespace App\Services\Booking;

use App\Models\Appointment;
use App\Models\AppointmentReminder;
use App\Models\ClinicalResource;
use App\Services\Messaging\SmsManager;
use App\Services\WebhookDispatcherService;
use App\Services\Workflows\WorkflowEngineService;

final class AppointmentCancellationService
{
    public function __construct(
        private readonly BookingEngineV4Service $bookingEngine,
        private readonly SmsManager $smsManager
    ) {}

    /**
     * Cancel an appointment, cancel pending reminders, free its clinical resource,
     * notify matching waitlist entries and fire appointment.cancelled integrations.
     *
     * @return array{notified_waitlist_ids: array<int, int>}
     */
    public function cancel(Appointment $appointment, ?string $reason = null, bool $softDelete = false): array
    {
        $notifiedIds = [];

        if ($appointment->status !== 'cancelled') {
            $appointment->update([
                'status' => 'cancelled',
                'cancelled_at' => now(),
                'cancellation_reason' => $reason,
            ]);

            AppointmentReminder::where('appointment_id', $appointment->id)
                ->where('status', 'pending')
                ->update(['status' => 'cancelled']);

            if ($appointment->clinical_resource_id) {
                ClinicalResource::whereKey($appointment->clinical_resource_id)
                    ->where('current_appointment_id', $appointment->id)
                    ->update([
                        'status' => 'available',
                        'current_appointment_id' => null,
                    ]);
            }

            $appointment->loadMissing(['contact', 'service', 'staff']);
            $dateLabel = $appointment->starts_at?->format('Y-m-d') ?? '';
            $timeLabel = $appointment->starts_at?->format('H:i') ?? '';
            $serviceName = $appointment->service?->name ?? 'نوبت';

            foreach ($this->bookingEngine->matchWaitlistForAppointment($appointment) as $entry) {
                $phone = (string) ($entry->contact?->phone_primary ?? '');
                if ($phone === '') {
                    continue;
                }

                $body = "{$entry->contact->full_name} عزیز، نوبت «{$serviceName}» در تاریخ {$dateLabel} ساعت {$timeLabel} آزاد شد. برای رزرو با ما تماس بگیرید.";
                $this->smsManager->sendSms($phone, $body, $entry->contact_id, null, [
                    'reference_type' => 'waitlist',
                    'reference_id' => $entry->id,
                ]);

                $entry->update([
                    'status' => 'notified',
                    'notified_at' => now(),
                ]);

                $notifiedIds[] = (int) $entry->id;
            }

            $payload = [
                'appointment_id' => $appointment->id,
                'contact_id' => $appointment->contact_id,
                'staff_id' => $appointment->staff_id,
                'service_id' => $appointment->service_id,
                'starts_at' => $appointment->starts_at?->toIso8601String(),
                'reason' => $reason,
            ];

            app(WebhookDispatcherService::class)->dispatchAsync('appointment.cancelled', $payload);
            app(WorkflowEngineService::class)->fire('appointment.cancelled', $payload);
        }

        if ($softDelete) {
            $appointment->delete();
        }

        return ['notified_waitlist_ids' => $notifiedIds];
    }
}
