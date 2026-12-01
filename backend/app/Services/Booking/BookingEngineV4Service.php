<?php

namespace App\Services\Booking;

use App\Models\Appointment;
use App\Models\BookingSlotHold;
use App\Models\BookingWaitlist;
use App\Models\Holiday;
use App\Models\Service;
use App\Models\Staff;
use App\Models\StaffBreak;
use App\Models\StaffSchedule;
use App\Models\StaffTimeOff;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * 4-Layer Merge Policy Booking Engine (Global -> Service -> Staff -> Date Exceptions)
 * with Atomic SlotHold TTL & Waitlist Matching.
 */
final class BookingEngineV4Service
{
    /**
     * Generate available time slots for a service + staff on a specific date.
     *
     * @return array{date: string, is_closed: bool, reason: ?string, capacity_per_slot: int, capacity_per_day: ?int, remaining_day_capacity: ?int, slots: list<array<string, mixed>>}
     */
    public function getAvailableSlots(int $serviceId, int $staffId, string $dateStr): array
    {
        $date = Carbon::parse($dateStr)->startOfDay();
        $service = Service::findOrFail($serviceId);
        $staff = Staff::findOrFail($staffId);

        // Layer 1 (Highest Priority): Global Holiday or Staff Time-Off Date Exception
        $holiday = Holiday::whereDate('date', $date->toDateString())->first();
        if ($holiday) {
            return $this->closedResponse($date->toDateString(), "تعطیل رسمی: {$holiday->name}");
        }

        $fullDayOff = StaffTimeOff::where('staff_id', $staff->id)
            ->whereDate('date', $date->toDateString())
            ->whereNull('start_time')
            ->first();
        if ($fullDayOff) {
            return $this->closedResponse($date->toDateString(), $fullDayOff->reason ?: 'مرخصی روزانه کارشناس');
        }

        // Layer 2: Staff-Service pivot override (duration/price)
        $pivot = DB::table('service_staff')
            ->where('service_id', $service->id)
            ->where('staff_id', $staff->id)
            ->first();

        if ($pivot && ! $pivot->is_active) {
            return $this->closedResponse($date->toDateString(), 'این سرویس برای کارشناس انتخابی غیرفعال است.');
        }

        $duration = (int) ($pivot->override_duration_minutes ?? $service->duration_minutes ?? 30);
        $bufferBefore = (int) ($service->buffer_before_minutes ?? 0);
        $bufferAfter = (int) ($service->buffer_after_minutes ?? $service->buffer_minutes ?? 10);
        $stepMinutes = max(10, $duration + $bufferBefore + $bufferAfter);
        $capacityPerSlot = max(1, (int) ($service->capacity_per_slot ?? 1));
        $capacityPerDay = $service->capacity_per_day ? (int) $service->capacity_per_day : null;

        // Layer 3: Staff Weekly Schedule (fallback to 09:00-17:00 Global Default)
        $dayName = strtolower($date->englishDayOfWeek);
        $schedule = StaffSchedule::where('staff_id', $staff->id)
            ->where('day_of_week', $dayName)
            ->first();

        if ($schedule && ! $schedule->is_working) {
            return $this->closedResponse($date->toDateString(), 'روز غیرکاری کارشناس');
        }

        $workStart = Carbon::parse($date->toDateString().' '.($schedule->start_time ?? '09:00'));
        $workEnd = Carbon::parse($date->toDateString().' '.($schedule->end_time ?? '17:00'));

        // Breaks + Partial Time-Offs
        $breaks = StaffBreak::where('staff_id', $staff->id)
            ->where('day_of_week', $dayName)
            ->get();
        $partialOffs = StaffTimeOff::where('staff_id', $staff->id)
            ->whereDate('date', $date->toDateString())
            ->whereNotNull('start_time')
            ->get();

        // Active Appointments & Unexpired Slot Holds on this day
        $appointments = Appointment::where('staff_id', $staff->id)
            ->whereDate('starts_at', $date->toDateString())
            ->whereNotIn('status', ['cancelled', 'no_show'])
            ->get(['starts_at', 'ends_at']);

        $activeHolds = BookingSlotHold::where('staff_id', $staff->id)
            ->whereDate('starts_at', $date->toDateString())
            ->whereNull('consumed_at')
            ->where('expires_at', '>', now())
            ->get(['starts_at', 'ends_at']);

        $dayUsedCount = $appointments->count() + $activeHolds->count();
        $remainingDayCapacity = $capacityPerDay !== null ? max(0, $capacityPerDay - $dayUsedCount) : null;

        $slots = [];
        $cursor = $workStart->copy();

        while ($cursor->copy()->addMinutes($duration)->lte($workEnd)) {
            $slotStart = $cursor->copy();
            $slotEnd = $cursor->copy()->addMinutes($duration);

            $blockedByBreak = false;
            foreach ($breaks as $b) {
                $bStart = Carbon::parse($date->toDateString().' '.$b->start_time);
                $bEnd = Carbon::parse($date->toDateString().' '.$b->end_time);
                if ($slotStart->lt($bEnd) && $slotEnd->gt($bStart)) {
                    $blockedByBreak = true;
                    break;
                }
            }
            if (! $blockedByBreak) {
                foreach ($partialOffs as $off) {
                    $oStart = Carbon::parse($date->toDateString().' '.$off->start_time);
                    $oEnd = Carbon::parse($date->toDateString().' '.$off->end_time);
                    if ($slotStart->lt($oEnd) && $slotEnd->gt($oStart)) {
                        $blockedByBreak = true;
                        break;
                    }
                }
            }

            if (! $blockedByBreak) {
                $overlappingAppts = $appointments->filter(
                    fn ($a) => $slotStart->lt(Carbon::parse($a->ends_at)) && $slotEnd->gt(Carbon::parse($a->starts_at))
                )->count();

                $overlappingHolds = $activeHolds->filter(
                    fn ($h) => $slotStart->lt(Carbon::parse($h->ends_at)) && $slotEnd->gt(Carbon::parse($h->starts_at))
                )->count();

                $used = $overlappingAppts + $overlappingHolds;
                $remaining = max(0, $capacityPerSlot - $used);
                if ($remainingDayCapacity !== null && $remainingDayCapacity <= 0) {
                    $remaining = 0;
                }

                $slots[] = [
                    'starts_at' => $slotStart->toIso8601String(),
                    'ends_at' => $slotEnd->toIso8601String(),
                    'time_label' => $slotStart->format('H:i'),
                    'end_label' => $slotEnd->format('H:i'),
                    'available' => $remaining > 0,
                    'remaining_capacity' => $remaining,
                    'held_count' => $overlappingHolds,
                ];
            }

            $cursor->addMinutes($stepMinutes);
        }

        return [
            'date' => $date->toDateString(),
            'is_closed' => false,
            'reason' => null,
            'duration_minutes' => $duration,
            'capacity_per_slot' => $capacityPerSlot,
            'capacity_per_day' => $capacityPerDay,
            'remaining_day_capacity' => $remainingDayCapacity,
            'slots' => $slots,
        ];
    }

    /**
     * Atomically hold a slot for TTL minutes to prevent double-booking / overbooking.
     */
    public function createSlotHold(
        int $serviceId,
        int $staffId,
        string $startsAt,
        ?int $contactId = null,
        ?int $userId = null,
        int $ttlMinutes = 5
    ): BookingSlotHold {
        return DB::transaction(function () use ($serviceId, $staffId, $startsAt, $contactId, $userId, $ttlMinutes): BookingSlotHold {
            $service = Service::findOrFail($serviceId);
            $start = Carbon::parse($startsAt);
            $duration = (int) ($service->duration_minutes ?: 30);
            $end = $start->copy()->addMinutes($duration);
            $capacity = max(1, (int) ($service->capacity_per_slot ?? 1));

            // Purge expired holds first
            BookingSlotHold::where('expires_at', '<=', now())->whereNull('consumed_at')->delete();

            $usedAppts = Appointment::where('staff_id', $staffId)
                ->whereNotIn('status', ['cancelled', 'no_show'])
                ->where('starts_at', '<', $end)
                ->where('ends_at', '>', $start)
                ->count();

            $usedHolds = BookingSlotHold::where('staff_id', $staffId)
                ->whereNull('consumed_at')
                ->where('expires_at', '>', now())
                ->where('starts_at', '<', $end)
                ->where('ends_at', '>', $start)
                ->count();

            if (($usedAppts + $usedHolds) >= $capacity) {
                throw new RuntimeException('ظرفیت این اسلات زمانی تکمیل یا توسط کاربر دیگری رزرو موقت شده است.');
            }

            return BookingSlotHold::create([
                'token' => 'hold_'.Str::random(24),
                'service_id' => $serviceId,
                'staff_id' => $staffId,
                'starts_at' => $start,
                'ends_at' => $end,
                'contact_id' => $contactId,
                'created_by' => $userId,
                'expires_at' => now()->addMinutes($ttlMinutes),
            ]);
        });
    }

    /**
     * Find matching waiting-list clients when an appointment is cancelled.
     */
    public function matchWaitlistForAppointment(Appointment $appointment): array
    {
        return BookingWaitlist::with(['contact:id,first_name,last_name,phone_primary', 'service:id,name'])
            ->where('status', 'waiting')
            ->where('service_id', $appointment->service_id)
            ->whereDate('preferred_date', Carbon::parse($appointment->starts_at)->toDateString())
            ->where(function ($q) use ($appointment): void {
                $q->whereNull('staff_id')->orWhere('staff_id', $appointment->staff_id);
            })
            ->orderBy('created_at')
            ->limit(10)
            ->get()
            ->all();
    }

    private function closedResponse(string $date, string $reason): array
    {
        return [
            'date' => $date,
            'is_closed' => true,
            'reason' => $reason,
            'capacity_per_slot' => 0,
            'capacity_per_day' => 0,
            'remaining_day_capacity' => 0,
            'slots' => [],
        ];
    }
}
