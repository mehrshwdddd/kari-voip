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
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Unified 4-Layer Merge Policy Booking Engine (Global -> Service -> Staff -> Date Exceptions)
 * with atomic SlotHold TTL, database row locking and Waitlist Matching.
 *
 * This is the single availability source used by AppointmentController,
 * BookingV4Controller and the AI IVR engine.
 */
final class BookingEngineV4Service
{
    /**
     * Check if a staff member is available for a given service starting at $startsAt.
     *
     * @return array{available: bool, reason: ?string}
     */
    public function checkSlot(
        Staff $staff,
        Service $service,
        CarbonInterface $startsAt,
        ?int $ignoreAppointmentId = null
    ): array {
        $start = Carbon::instance($startsAt);
        $dateString = $start->toDateString();
        $timezone = $start->getTimezone();

        $holiday = Holiday::whereDate('date', $dateString)->first();
        if ($holiday) {
            return [
                'available' => false,
                'reason' => "این تاریخ در تقویم تعطیلات رسمی ثبت شده است ({$holiday->name}).",
            ];
        }

        $timeOffs = StaffTimeOff::where('staff_id', $staff->id)
            ->whereDate('date', $dateString)
            ->get();

        foreach ($timeOffs as $off) {
            if (empty($off->start_time) || empty($off->end_time)) {
                return [
                    'available' => false,
                    'reason' => $off->reason ?: 'کارشناس در این تاریخ مرخصی کامل دارد.',
                ];
            }
        }

        $pivot = DB::table('service_staff')
            ->where('service_id', $service->id)
            ->where('staff_id', $staff->id)
            ->first();

        if ($pivot && ! $pivot->is_active) {
            return [
                'available' => false,
                'reason' => 'این سرویس برای کارشناس انتخابی غیرفعال است.',
            ];
        }

        $duration = max(5, (int) ($pivot->override_duration_minutes ?? $service->duration_minutes ?? 30));
        // Legacy buffer_minutes applies on both sides; new V4 columns can extend it.
        $legacyBuffer = max(0, (int) ($service->buffer_minutes ?? 0));
        $bufferBefore = max((int) ($service->buffer_before_minutes ?? 0), $legacyBuffer);
        $bufferAfter = max((int) ($service->buffer_after_minutes ?? 0), $legacyBuffer);
        $end = $start->copy()->addMinutes($duration);

        $dayName = strtolower($start->englishDayOfWeek);
        $schedule = StaffSchedule::where('staff_id', $staff->id)
            ->where('day_of_week', $dayName)
            ->first();

        if ($schedule && ! $schedule->is_working) {
            return [
                'available' => false,
                'reason' => 'کارشناس در این روز هفته ساعت کاری فعال ندارد.',
            ];
        }

        $workStart = Carbon::parse($dateString.' '.($schedule->start_time ?? '09:00'), $timezone);
        $workEnd = Carbon::parse($dateString.' '.($schedule->end_time ?? '17:00'), $timezone);

        if ($start->lt($workStart) || $end->gt($workEnd)) {
            return [
                'available' => false,
                'reason' => 'زمان انتخاب‌شده خارج از ساعت کاری کارشناس است.',
            ];
        }

        $breaks = StaffBreak::where('staff_id', $staff->id)
            ->where('day_of_week', $dayName)
            ->get();

        foreach ($breaks as $brk) {
            $breakStart = Carbon::parse($dateString.' '.$brk->start_time, $timezone);
            $breakEnd = Carbon::parse($dateString.' '.$brk->end_time, $timezone);

            if ($start->lt($breakEnd) && $end->gt($breakStart)) {
                return [
                    'available' => false,
                    'reason' => 'زمان انتخاب‌شده با ساعت استراحت کارشناس تداخل دارد.',
                ];
            }
        }

        foreach ($timeOffs as $off) {
            $offStart = Carbon::parse($dateString.' '.$off->start_time, $timezone);
            $offEnd = Carbon::parse($dateString.' '.$off->end_time, $timezone);

            if ($start->lt($offEnd) && $end->gt($offStart)) {
                return [
                    'available' => false,
                    'reason' => 'زمان انتخاب‌شده با مرخصی ساعتی کارشناس تداخل دارد.',
                ];
            }
        }

        $windowStart = $start->copy()->subMinutes($bufferBefore);
        $windowEnd = $end->copy()->addMinutes($bufferAfter);

        $overlappingAppointments = Appointment::where('staff_id', $staff->id)
            ->whereNotIn('status', ['cancelled', 'no_show'])
            ->where('starts_at', '<', $windowEnd)
            ->where('ends_at', '>', $windowStart)
            ->when($ignoreAppointmentId, fn ($q) => $q->where('id', '!=', $ignoreAppointmentId));

        $capacityPerSlot = max(1, (int) ($service->capacity_per_slot ?? 1));
        $capacityPerDay = $service->capacity_per_day ? (int) $service->capacity_per_day : null;

        $usedAppointments = (clone $overlappingAppointments)->count();

        $usedHolds = BookingSlotHold::where('staff_id', $staff->id)
            ->whereNull('consumed_at')
            ->where('expires_at', '>', now())
            ->where('starts_at', '<', $windowEnd)
            ->where('ends_at', '>', $windowStart)
            ->count();

        if (($usedAppointments + $usedHolds) >= $capacityPerSlot) {
            return [
                'available' => false,
                'reason' => 'این بازه زمانی (یا زمان تنفس بین دو نوبت) قبلاً رزرو یا قفل موقت شده است.',
            ];
        }

        if ($capacityPerDay !== null) {
            $dayAppointments = Appointment::where('staff_id', $staff->id)
                ->whereDate('starts_at', $dateString)
                ->whereNotIn('status', ['cancelled', 'no_show'])
                ->when($ignoreAppointmentId, fn ($q) => $q->where('id', '!=', $ignoreAppointmentId))
                ->count();

            $dayHolds = BookingSlotHold::where('staff_id', $staff->id)
                ->whereDate('starts_at', $dateString)
                ->whereNull('consumed_at')
                ->where('expires_at', '>', now())
                ->count();

            if (($dayAppointments + $dayHolds) >= $capacityPerDay) {
                return [
                    'available' => false,
                    'reason' => 'ظرفیت روزانه این خدمت برای کارشناس تکمیل شده است.',
                ];
            }
        }

        return [
            'available' => true,
            'reason' => null,
        ];
    }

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
            ->where(function ($q): void {
                $q->whereNull('start_time')->orWhere('start_time', '');
            })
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

        $duration = max(5, (int) ($pivot->override_duration_minutes ?? $service->duration_minutes ?? 30));
        // Legacy buffer_minutes applies on both sides; new V4 columns can extend it.
        $legacyBuffer = max(0, (int) ($service->buffer_minutes ?? 0));
        $bufferBefore = max((int) ($service->buffer_before_minutes ?? 0), $legacyBuffer);
        $bufferAfter = max((int) ($service->buffer_after_minutes ?? 0), $legacyBuffer);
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
            ->where('start_time', '!=', '')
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
            $windowStart = $slotStart->copy()->subMinutes($bufferBefore);
            $windowEnd = $slotEnd->copy()->addMinutes($bufferAfter);

            $blocked = false;
            foreach ($breaks as $b) {
                $bStart = Carbon::parse($date->toDateString().' '.$b->start_time);
                $bEnd = Carbon::parse($date->toDateString().' '.$b->end_time);
                if ($slotStart->lt($bEnd) && $slotEnd->gt($bStart)) {
                    $blocked = true;
                    break;
                }
            }
            if (! $blocked) {
                foreach ($partialOffs as $off) {
                    $oStart = Carbon::parse($date->toDateString().' '.$off->start_time);
                    $oEnd = Carbon::parse($date->toDateString().' '.$off->end_time);
                    if ($slotStart->lt($oEnd) && $slotEnd->gt($oStart)) {
                        $blocked = true;
                        break;
                    }
                }
            }

            if (! $blocked) {
                $overlappingAppts = $appointments->filter(
                    fn ($a) => $windowStart->lt(Carbon::parse($a->ends_at)) && $windowEnd->gt(Carbon::parse($a->starts_at))
                )->count();

                $overlappingHolds = $activeHolds->filter(
                    fn ($h) => $windowStart->lt(Carbon::parse($h->ends_at)) && $windowEnd->gt(Carbon::parse($h->starts_at))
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
                    'start_time' => $slotStart->format('H:i'),
                    'end_time' => $slotEnd->format('H:i'),
                    'available' => $remaining > 0,
                    'reason' => $remaining > 0 ? null : 'ظرفیت این بازه زمانی تکمیل شده است.',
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
     * Uses a database row lock on the staff row inside a transaction.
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
            // Real DB lock: serializes concurrent bookings for this staff member.
            Staff::whereKey($staffId)->lockForUpdate()->first();

            $service = Service::findOrFail($serviceId);
            $pivot = DB::table('service_staff')
                ->where('service_id', $serviceId)
                ->where('staff_id', $staffId)
                ->first();

            if ($pivot && ! $pivot->is_active) {
                throw new RuntimeException('این سرویس برای کارشناس انتخابی غیرفعال است.');
            }

            $start = Carbon::parse($startsAt);
            $duration = max(5, (int) ($pivot->override_duration_minutes ?? $service->duration_minutes ?? 30));
            $bufferBefore = max(0, (int) ($service->buffer_before_minutes ?? 0));
            $bufferAfter = max(
                (int) ($service->buffer_after_minutes ?? 0),
                (int) ($service->buffer_minutes ?? 0)
            );
            $end = $start->copy()->addMinutes($duration);
            $windowStart = $start->copy()->subMinutes($bufferBefore);
            $windowEnd = $end->copy()->addMinutes($bufferAfter);
            $capacity = max(1, (int) ($service->capacity_per_slot ?? 1));

            // Purge expired holds first
            BookingSlotHold::where('expires_at', '<=', now())->whereNull('consumed_at')->delete();

            $usedAppts = Appointment::where('staff_id', $staffId)
                ->whereNotIn('status', ['cancelled', 'no_show'])
                ->where('starts_at', '<', $windowEnd)
                ->where('ends_at', '>', $windowStart)
                ->count();

            $usedHolds = BookingSlotHold::where('staff_id', $staffId)
                ->whereNull('consumed_at')
                ->where('expires_at', '>', now())
                ->where('starts_at', '<', $windowEnd)
                ->where('ends_at', '>', $windowStart)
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
