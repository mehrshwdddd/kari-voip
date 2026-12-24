<?php

namespace Tests\Unit;

use App\Services\Booking\BookingPolicyService;
use PHPUnit\Framework\TestCase;

final class BookingPolicyHelpersTest extends TestCase
{
    public function test_normalizes_clock_values_safely(): void
    {
        $this->assertSame('09:00', BookingPolicyService::normalizeTime('9:00'));
        $this->assertSame('13:30', BookingPolicyService::normalizeTime(' 13:30:00 '));
        $this->assertSame('00:05', BookingPolicyService::normalizeTime('00:05'));
        $this->assertNull(BookingPolicyService::normalizeTime('0:5'));
        $this->assertNull(BookingPolicyService::normalizeTime('24:00'));
        $this->assertNull(BookingPolicyService::normalizeTime('12:75'));
        $this->assertNull(BookingPolicyService::normalizeTime('not-a-time'));
        $this->assertNull(BookingPolicyService::normalizeTime(null));
    }

    public function test_converts_clock_to_minutes(): void
    {
        $this->assertSame(0, BookingPolicyService::clockToMinutes('00:00'));
        $this->assertSame(540, BookingPolicyService::clockToMinutes('09:00'));
        $this->assertSame(810, BookingPolicyService::clockToMinutes('13:30'));
        $this->assertSame(1439, BookingPolicyService::clockToMinutes('23:59'));
        $this->assertNull(BookingPolicyService::clockToMinutes('25:00'));
    }

    public function test_detects_overlapping_minute_ranges(): void
    {
        // 09:00-10:00 overlaps 09:30-10:30
        $this->assertTrue(BookingPolicyService::overlapsMinutes(540, 600, 570, 630));
        // Touching ranges are not overlapping: 09:00-10:00 and 10:00-11:00
        $this->assertFalse(BookingPolicyService::overlapsMinutes(540, 600, 600, 660));
        // Completely separate ranges
        $this->assertFalse(BookingPolicyService::overlapsMinutes(540, 600, 780, 840));
        // Break fully inside a slot: 12:00-13:00 inside 11:30-13:30
        $this->assertTrue(BookingPolicyService::overlapsMinutes(690, 810, 720, 780));
    }
}
