<?php

namespace App\Services\Booking;

use App\Models\Holiday;
use App\Models\Service;
use App\Models\Staff;
use App\Models\StaffBreak;
use App\Models\StaffSchedule;
use App\Models\StaffTimeOff;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

/**
 * Layered availability policy resolver.
 *
 * Layers (lowest to highest priority):
 *   GLOBAL (09:00-17:00 defaults, 30 minute slots, capacity 1)
 *   SERVICE (duration, buffers, capacity per slot/day)
 *   STAFF (weekly schedule window + optional duration/capacity limits)
 *   STAFF_SERVICE (pivot overrides: duration, active flag)
 *   EXCEPTIONS (holidays, full-day time off, partial time off, staff breaks)
 *
 * Every resolved value is returned together with `rule_source` and a layer map,
 * so the UI can explain where a working window or capacity came from.
 */
final class BookingPolicyService
{
    public const DEFAULT_WORK_START = '09:00';

    public const DEFAULT_WORK_END = '17:00';

    /**
     * @return array{
     *     date: string,
     *     is_closed: bool,
     *     reason: ?string,
     *     rule_source: string,
     *     work_start: ?string,
     *     work_end: ?string,
     *     breaks: list<array{start: string, end: string, label: ?string, source: string}>,
     *     slot_duration_minutes: int,
     *     buffer_before_minutes: int,
     *     buffer_after_minutes: int,
     *     capacity_per_slot: int,
     *     capacity_per_day: ?int,
     *     layers: array<string, mixed>
     * }
     */
    public function resolve(Service $service, Staff $staff, CarbonInterface $date, ?string $timezone = null): array
    {
        $tz = $timezone ?: (string) config('app.timezone', 'UTC');
        $dateStr = $date->toDateString();
        $localDate = Carbon::createFromFormat('Y-m-d', $dateStr, $tz)->startOfDay();
        $dayName = strtolower($localDate->englishDayOfWeek);

        // GLOBAL layer
        $workStart = self::DEFAULT_WORK_START;
        $workEnd = self::DEFAULT_WORK_END;
        $duration = 30;
        $bufferBefore = 0;
        $bufferAfter = 0;
        $capacityPerSlot = 1;
        $capacityPerDay = null;
        $ruleSource = 'GLOBAL';
        $layers = [
            'GLOBAL' => [
                'source' => 'GLOBAL',
                'work_start' => $workStart,
                'work_end' => $workEnd,
                'slot_duration_minutes' => $duration,
                'capacity_per_slot' => $capacityPerSlot,
                'capacity_per_day' => null,
            ],
        ];

        // SERVICE layer
        $legacyBuffer = max(0, (int) ($service->buffer_minutes ?? 0));
        $duration = max(5, (int) ($service->duration_minutes ?: 30));
        $bufferBefore = max((int) ($service->buffer_before_minutes ?? 0), $legacyBuffer);
        $bufferAfter = max((int) ($service->buffer_after_minutes ?? 0), $legacyBuffer);
        $capacityPerSlot = max(1, (int) ($service->capacity_per_slot ?? 1));
        $capacityPerDay = $service->capacity_per_day ? max(1, (int) $service->capacity_per_day) : null;
        $ruleSource = 'SERVICE';
        $layers['SERVICE'] = [
            'source' => 'SERVICE',
            'slot_duration_minutes' => $duration,
            'buffer_before_minutes' => $bufferBefore,
            'buffer_after_minutes' => $bufferAfter,
            'capacity_per_slot' => $capacityPerSlot,
            'capacity_per_day' => $capacityPerDay,
        ];

        // STAFF layer (weekly schedule + optional capacity/duration limits)
        $schedule = StaffSchedule::query()
            ->where('staff_id', $staff->id)
            ->where('day_of_week', $dayName)
            ->first();

        if ($schedule) {
            $scheduleStart = self::normalizeTime($schedule->start_time);
            $scheduleEnd = self::normalizeTime($schedule->end_time);
            if ($scheduleStart !== null) {
                $workStart = $scheduleStart;
            }
            if ($scheduleEnd !== null) {
                $workEnd = $scheduleEnd;
            }
            if (! empty($schedule->slot_duration_minutes)) {
                $duration = max(5, (int) $schedule->slot_duration_minutes);
            }
            if (! empty($schedule->capacity_per_slot)) {
                $capacityPerSlot = min($capacityPerSlot, max(1, (int) $schedule->capacity_per_slot));
            }
            if (! empty($schedule->capacity_per_day)) {
                $scheduleDayCap = max(1, (int) $schedule->capacity_per_day);
                $capacityPerDay = $capacityPerDay !== null ? min($capacityPerDay, $scheduleDayCap) : $scheduleDayCap;
            }
            $ruleSource = 'STAFF';
            $layers['STAFF'] = [
                'source' => $staff->name ?? 'STAFF',
                'day_of_week' => $dayName,
                'is_working' => (bool) $schedule->is_working,
                'work_start' => $workStart,
                'work_end' => $workEnd,
            ];
        }

        // STAFF_SERVICE pivot layer
        $pivot = DB::table('service_staff')
            ->where('service_id', $service->id)
            ->where('staff_id', $staff->id)
            ->first();

        if ($pivot) {
            if (! empty($pivot->override_duration_minutes)) {
                $duration = max(5, (int) $pivot->override_duration_minutes);
                $ruleSource = 'STAFF_SERVICE';
            }
            $layers['STAFF_SERVICE'] = [
                'source' => 'STAFF_SERVICE',
                'is_active' => (bool) $pivot->is_active,
                'override_duration_minutes' => $pivot->override_duration_minutes !== null ? (int) $pivot->override_duration_minutes : null,
            ];
        }

        // Breaks (weekly staff breaks) - only relevant when the day is open
        $breaks = [];
        foreach (StaffBreak::query()->where('staff_id', $staff->id)->where('day_of_week', $dayName)->get() as $break) {
            $start = self::normalizeTime($break->start_time);
            $end = self::normalizeTime($break->end_time);
            if ($start !== null && $end !== null && $start < $end) {
                $breaks[] = [
                    'start' => $start,
                    'end' => $end,
                    'label' => $break->label,
                    'source' => 'STAFF_BREAK',
                ];
            }
        }

        // EXCEPTIONS layer
        $closedReason = null;
        $closedSource = null;

        $holiday = Holiday::query()->whereDate('date', $dateStr)->first();
        if ($holiday) {
            $closedReason = "تعطیل رسمی: {$holiday->name}";
            $closedSource = 'EXCEPTION';
        }

        $timeOffs = StaffTimeOff::query()
            ->where('staff_id', $staff->id)
            ->whereDate('date', $dateStr)
            ->get();

        foreach ($timeOffs as $off) {
            $offStart = self::normalizeTime($off->start_time);
            $offEnd = self::normalizeTime($off->end_time);
            if ($offStart === null || $offEnd === null) {
                if ($closedReason === null) {
                    $closedReason = $off->reason ?: 'مرخصی روزانه کارشناس';
                    $closedSource = 'EXCEPTION';
                }

                continue;
            }
            if ($offStart < $offEnd) {
                $breaks[] = [
                    'start' => $offStart,
                    'end' => $offEnd,
                    'label' => $off->reason ?: 'مرخصی ساعتی',
                    'source' => 'TIME_OFF',
                ];
            }
        }

        if ($closedReason === null && $service->is_active === false) {
            $closedReason = 'این خدمت غیرفعال است.';
            $closedSource = 'SERVICE';
        }

        if ($closedReason === null && $pivot && ! $pivot->is_active) {
            $closedReason = 'این سرویس برای کارشناس انتخابی غیرفعال است.';
            $closedSource = 'STAFF_SERVICE';
        }

        if ($closedReason === null && $schedule && ! $schedule->is_working) {
            $closedReason = 'کارشناس در این روز هفته ساعت کاری فعال ندارد.';
            $closedSource = 'STAFF';
        }

        if ($closedReason === null && $workStart >= $workEnd) {
            $closedReason = 'بازه ساعت کاری این روز معتبر نیست.';
            $closedSource = 'STAFF';
        }

        if ($closedReason !== null) {
            return [
                'date' => $dateStr,
                'is_closed' => true,
                'reason' => $closedReason,
                'rule_source' => $closedSource ?? $ruleSource,
                'work_start' => null,
                'work_end' => null,
                'breaks' => [],
                'slot_duration_minutes' => $duration,
                'buffer_before_minutes' => $bufferBefore,
                'buffer_after_minutes' => $bufferAfter,
                'capacity_per_slot' => $capacityPerSlot,
                'capacity_per_day' => $capacityPerDay,
                'layers' => $layers,
            ];
        }

        return [
            'date' => $dateStr,
            'is_closed' => false,
            'reason' => null,
            'rule_source' => $ruleSource,
            'work_start' => $workStart,
            'work_end' => $workEnd,
            'breaks' => $breaks,
            'slot_duration_minutes' => $duration,
            'buffer_before_minutes' => $bufferBefore,
            'buffer_after_minutes' => $bufferAfter,
            'capacity_per_slot' => $capacityPerSlot,
            'capacity_per_day' => $capacityPerDay,
            'layers' => $layers,
        ];
    }

    public static function normalizeTime(?string $time): ?string
    {
        if ($time === null) {
            return null;
        }
        $time = trim($time);
        if (! preg_match('/^(\d{1,2}):(\d{2})(?::\d{2})?$/', $time, $matches)) {
            return null;
        }
        $hour = (int) $matches[1];
        $minute = (int) $matches[2];
        if ($hour < 0 || $hour > 23 || $minute < 0 || $minute > 59) {
            return null;
        }

        return sprintf('%02d:%02d', $hour, $minute);
    }

    public static function clockToMinutes(?string $time): ?int
    {
        $normalized = self::normalizeTime($time);
        if ($normalized === null) {
            return null;
        }
        [$hour, $minute] = array_map('intval', explode(':', $normalized));

        return ($hour * 60) + $minute;
    }

    public static function overlapsMinutes(int $aStart, int $aEnd, int $bStart, int $bEnd): bool
    {
        return $aStart < $bEnd && $aEnd > $bStart;
    }
}
