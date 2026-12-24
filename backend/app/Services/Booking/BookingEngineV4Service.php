<?php

namespace App\Services\Booking;

use App\Models\Appointment;
use App\Models\BookingSlotHold;
use App\Models\BookingWaitlist;
use App\Models\Service;
use App\Models\Staff;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Unified layered booking engine.
 *
 * Slot generation and capacity checks both read BookingPolicyService, so the
 * calendar, hold endpoint, operator booking and the AI IVR engine share one
 * availability source (GLOBAL -> SERVICE -> STAFF -> STAFF_SERVICE -> EXCEPTIONS).
 */
final class BookingEngineV4Service
{
    public function __construct(
        private readonly BookingPolicyService $policyService
    ) {}

    /**
     * Public helper used by the calendar UI to explain a day's policy.
     */
    public function getPolicy(int $serviceId, int $staffId, string $dateStr, ?string $timezone = null): array
    {
        $service = Service::findOrFail($serviceId);
        $staff = Staff::findOrFail($staffId);
        $tz = $timezone ?: (string) config('app.timezone', 'UTC');
        $date = Carbon::createFromFormat('Y-m-d', $dateStr, $tz)->startOfDay();

        return $this->policyService->resolve($service, $staff, $date, $tz);
    }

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
        $tz = $start->getTimezone()->getName();
        $dateStr = $start->toDateString();

        $policy = $this->policyService->resolve($service, $staff, $start->copy(), $tz);

        if ($policy['is_closed']) {
            return [
                'available' => false,
                'reason' => $policy['reason'] ?? 'این روز تعطیل است.',
            ];
        }

        $workStart = Carbon::parse($dateStr.' '.$policy['work_start'], $tz);
        $workEnd = Carbon::parse($dateStr.' '.$policy['work_end'], $tz);
        $duration = (int) $policy['slot_duration_minutes'];
        $end = $start->copy()->addMinutes($duration);

        if ($start->lt($workStart) || $end->gt($workEnd)) {
            return [
                'available' => false,
                'reason' => 'زمان انتخاب‌شده خارج از ساعت کاری کارشناس است.',
            ];
        }

        foreach ($policy['breaks'] as $brk) {
            $breakStart = Carbon::parse($dateStr.' '.$brk['start'], $tz);
            $breakEnd = Carbon::parse($dateStr.' '.$brk['end'], $tz);
            if ($start->lt($breakEnd) && $end->gt($breakStart)) {
                return [
                    'available' => false,
                    'reason' => $brk['source'] === 'TIME_OFF'
                        ? 'زمان انتخاب‌شده با مرخصی ساعتی کارشناس تداخل دارد.'
                        : 'زمان انتخاب‌شده با ساعت استراحت کارشناس تداخل دارد.',
                ];
            }
        }

        $windowStart = $start->copy()->subMinutes((int) $policy['buffer_before_minutes']);
        $windowEnd = $end->copy()->addMinutes((int) $policy['buffer_after_minutes']);

        $usedAppointments = Appointment::query()
            ->where('staff_id', $staff->id)
            ->whereNotIn('status', ['cancelled', 'no_show'])
            ->where('starts_at', '<', $windowEnd)
            ->where('ends_at', '>', $windowStart)
            ->when($ignoreAppointmentId, fn ($q) => $q->where('id', '!=', $ignoreAppointmentId))
            ->count();

        // Purge expired holds so stale rows never block a slot.
        BookingSlotHold::query()
            ->where('expires_at', '<=', now())
            ->whereNull('consumed_at')
            ->delete();

        $usedHolds = BookingSlotHold::query()
            ->where('staff_id', $staff->id)
            ->whereNull('consumed_at')
            ->where('expires_at', '>', now())
            ->where('starts_at', '<', $windowEnd)
            ->where('ends_at', '>', $windowStart)
            ->count();

        if (($usedAppointments + $usedHolds) >= (int) $policy['capacity_per_slot']) {
            return [
                'available' => false,
                'reason' => 'این بازه زمانی (یا زمان تنفس بین دو نوبت) قبلاً رزرو یا قفل موقت شده است.',
            ];
        }

        if ($policy['capacity_per_day'] !== null) {
            $dayAppointments = Appointment::query()
                ->where('staff_id', $staff->id)
                ->whereDate('starts_at', $dateStr)
                ->whereNotIn('status', ['cancelled', 'no_show'])
                ->when($ignoreAppointmentId, fn ($q) => $q->where('id', '!=', $ignoreAppointmentId))
                ->count();

            $dayHolds = BookingSlotHold::query()
                ->where('staff_id', $staff->id)
                ->whereDate('starts_at', $dateStr)
                ->whereNull('consumed_at')
                ->where('expires_at', '>', now())
                ->count();

            if (($dayAppointments + $dayHolds) >= (int) $policy['capacity_per_day']) {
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
     * Generate time slots for a service + staff on a specific date.
     * Full slots are returned too (available=false, remaining_capacity=0) so
     * the UI can show them as disabled instead of throwing a server error.
     *
     * @return array<string, mixed>
     */
    public function getAvailableSlots(int $serviceId, int $staffId, string $dateStr): array
    {
        $tz = (string) config('app.timezone', 'UTC');
        $date = Carbon::createFromFormat('Y-m-d', $dateStr, $tz)->startOfDay();
        $service = Service::findOrFail($serviceId);
        $staff = Staff::findOrFail($staffId);
        $policy = $this->policyService->resolve($service, $staff, $date, $tz);

        if ($policy['is_closed'] || ! $policy['work_start'] || ! $policy['work_end']) {
            return $this->closedResponse($dateStr, $policy['reason'] ?? 'این روز تعطیل است.', $policy);
        }

        $workStart = Carbon::parse($dateStr.' '.$policy['work_start'], $tz);
        $workEnd = Carbon::parse($dateStr.' '.$policy['work_end'], $tz);
        $duration = (int) $policy['slot_duration_minutes'];
        $bufferBefore = (int) $policy['buffer_before_minutes'];
        $bufferAfter = (int) $policy['buffer_after_minutes'];
        $capacityPerSlot = max(1, (int) $policy['capacity_per_slot']);
        $capacityPerDay = $policy['capacity_per_day'] !== null ? (int) $policy['capacity_per_day'] : null;
        $stepMinutes = max(5, $duration + $bufferAfter);

        $appointments = Appointment::query()
            ->where('staff_id', $staff->id)
            ->whereDate('starts_at', $dateStr)
            ->whereNotIn('status', ['cancelled', 'no_show'])
            ->get(['starts_at', 'ends_at']);

        BookingSlotHold::query()
            ->where('expires_at', '<=', now())
            ->whereNull('consumed_at')
            ->delete();

        $activeHolds = BookingSlotHold::query()
            ->where('staff_id', $staff->id)
            ->whereDate('starts_at', $dateStr)
            ->whereNull('consumed_at')
            ->where('expires_at', '>', now())
            ->get(['starts_at', 'ends_at', 'expires_at']);

        $dayUsedCount = $appointments->count() + $activeHolds->count();
        $remainingDayCapacity = $capacityPerDay !== null ? max(0, $capacityPerDay - $dayUsedCount) : null;

        $slots = [];
        $cursor = $workStart->copy();

        while ($cursor->copy()->addMinutes($duration)->lte($workEnd)) {
            $slotStart = $cursor->copy();
            $slotEnd = $cursor->copy()->addMinutes($duration);

            $blocked = false;
            foreach ($policy['breaks'] as $brk) {
                $bStart = Carbon::parse($dateStr.' '.$brk['start'], $tz);
                $bEnd = Carbon::parse($dateStr.' '.$brk['end'], $tz);
                if ($slotStart->lt($bEnd) && $slotEnd->gt($bStart)) {
                    $blocked = true;
                    break;
                }
            }

            if (! $blocked) {
                $windowStart = $slotStart->copy()->subMinutes($bufferBefore);
                $windowEnd = $slotEnd->copy()->addMinutes($bufferAfter);

                $overlappingAppointments = $appointments->filter(
                    fn ($a) => $windowStart->lt(Carbon::parse($a->ends_at)) && $windowEnd->gt(Carbon::parse($a->starts_at))
                )->count();

                $overlappingHolds = $activeHolds->filter(
                    fn ($h) => $windowStart->lt(Carbon::parse($h->ends_at)) && $windowEnd->gt(Carbon::parse($h->starts_at))
                );

                $heldCount = $overlappingHolds->count();
                $used = $overlappingAppointments + $heldCount;
                $remaining = max(0, $capacityPerSlot - $used);
                if ($capacityPerDay !== null) {
                    $remaining = min($remaining, $remainingDayCapacity ?? 0);
                }

                $nearestExpiry = $overlappingHolds
                    ->map(fn ($h) => $h->expires_at ? Carbon::parse($h->expires_at) : null)
                    ->filter()
                    ->sort()
                    ->first();

                $isFull = $remaining <= 0;
                $reason = null;
                if ($isFull) {
                    $reason = $heldCount > 0 && $used === $capacityPerSlot
                        ? 'این اسلات به‌صورت موقت قفل شده است.'
                        : 'ظرفیت این بازه زمانی تکمیل شده است.';
                }

                $slots[] = [
                    'starts_at' => $slotStart->toIso8601String(),
                    'ends_at' => $slotEnd->toIso8601String(),
                    'start_time' => $slotStart->format('H:i'),
                    'end_time' => $slotEnd->format('H:i'),
                    'time_label' => $slotStart->format('H:i'),
                    'end_label' => $slotEnd->format('H:i'),
                    'available' => ! $isFull,
                    'is_full' => $isFull,
                    'reason' => $reason,
                    'remaining_capacity' => $remaining,
                    'held_count' => $heldCount,
                    'hold_expires_at' => $nearestExpiry?->toIso8601String(),
                    'capacity_per_slot' => $capacityPerSlot,
                ];
            }

            $cursor->addMinutes($stepMinutes);
        }

        return [
            'date' => $dateStr,
            'is_closed' => false,
            'reason' => null,
            'rule_source' => $policy['rule_source'],
            'work_start' => $policy['work_start'],
            'work_end' => $policy['work_end'],
            'breaks' => $policy['breaks'],
            'layers' => $policy['layers'],
            'duration_minutes' => $duration,
            'buffer_before_minutes' => $bufferBefore,
            'buffer_after_minutes' => $bufferAfter,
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
            $staff = Staff::findOrFail($staffId);
            $start = Carbon::parse($startsAt);

            $check = $this->checkSlot($staff, $service, $start);
            if (! $check['available']) {
                throw new RuntimeException($check['reason'] ?? 'این اسلات زمانی در دسترس نیست.');
            }

            $policy = $this->policyService->resolve($service, $staff, $start->copy(), $start->getTimezone()->getName());
            $end = $start->copy()->addMinutes((int) $policy['slot_duration_minutes']);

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
     * Higher priority entries are offered the freed slot first.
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
            ->orderByDesc('priority')
            ->orderBy('created_at')
            ->limit(10)
            ->get()
            ->all();
    }

    private function closedResponse(string $date, string $reason, array $policy = []): array
    {
        return [
            'date' => $date,
            'is_closed' => true,
            'reason' => $reason,
            'rule_source' => $policy['rule_source'] ?? 'EXCEPTION',
            'work_start' => null,
            'work_end' => null,
            'breaks' => [],
            'layers' => $policy['layers'] ?? [],
            'duration_minutes' => (int) ($policy['slot_duration_minutes'] ?? 30),
            'buffer_before_minutes' => (int) ($policy['buffer_before_minutes'] ?? 0),
            'buffer_after_minutes' => (int) ($policy['buffer_after_minutes'] ?? 0),
            'capacity_per_slot' => 0,
            'capacity_per_day' => 0,
            'remaining_day_capacity' => 0,
            'slots' => [],
        ];
    }
}
