<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Contact;
use App\Models\Holiday;
use App\Models\Service;
use App\Models\Staff;
use App\Models\StaffBreak;
use App\Models\StaffSchedule;
use App\Models\StaffTimeOff;
use App\Models\User;
use Carbon\Carbon;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

final class BookingPolicyEngineTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private string $date = '2026-12-26';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);
        $this->owner = User::factory()->create(['status' => 'active']);
        $this->owner->assignRole('owner');
    }

    private function dayName(string $date): string
    {
        return strtolower(Carbon::parse($date)->englishDayOfWeek);
    }

    private function makeStaffWithSchedule(string $date, string $start = '09:00', string $end = '17:00'): Staff
    {
        $staff = Staff::create([
            'name' => 'دکتر امیری',
            'title' => 'متخصص',
            'is_active' => true,
        ]);

        StaffSchedule::create([
            'staff_id' => $staff->id,
            'day_of_week' => $this->dayName($date),
            'start_time' => $start,
            'end_time' => $end,
            'is_working' => true,
        ]);

        return $staff;
    }

    private function makeContact(string $name = 'سارا', string $phone = '09128889900'): Contact
    {
        return Contact::create([
            'first_name' => $name,
            'last_name' => 'کاظمی',
            'phone_primary' => $phone,
        ]);
    }

    public function test_layered_policy_resolves_service_staff_pivot_breaks_and_exceptions(): void
    {
        $service = Service::create([
            'name' => 'مشاوره تخصصی',
            'duration_minutes' => 30,
            'buffer_minutes' => 0,
            'buffer_before_minutes' => 5,
            'buffer_after_minutes' => 10,
            'capacity_per_slot' => 2,
            'capacity_per_day' => 6,
            'price' => 1200000,
            'is_active' => true,
        ]);

        $staff = $this->makeStaffWithSchedule($this->date, '09:00', '17:00');
        StaffSchedule::where('staff_id', $staff->id)->update(['capacity_per_day' => 4]);

        DB::table('service_staff')->insert([
            'service_id' => $service->id,
            'staff_id' => $staff->id,
            'override_duration_minutes' => 45,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $res = $this->actingAs($this->owner, 'sanctum')
            ->getJson("/api/v1/booking-v4/policy?service_id={$service->id}&staff_id={$staff->id}&date={$this->date}")
            ->assertOk()
            ->assertJsonPath('is_closed', false)
            ->assertJsonPath('rule_source', 'STAFF_SERVICE')
            ->assertJsonPath('slot_duration_minutes', 45)
            ->assertJsonPath('buffer_before_minutes', 5)
            ->assertJsonPath('buffer_after_minutes', 10)
            ->assertJsonPath('capacity_per_slot', 2)
            ->assertJsonPath('capacity_per_day', 4)
            ->assertJsonPath('work_start', '09:00')
            ->assertJsonPath('work_end', '17:00');

        $this->assertArrayHasKey('layers', $res->json());
        $this->assertArrayHasKey('STAFF_SERVICE', $res->json('layers'));

        // Staff break + partial time off both become blocked intervals.
        StaffBreak::create([
            'staff_id' => $staff->id,
            'day_of_week' => $this->dayName($this->date),
            'start_time' => '13:00',
            'end_time' => '14:00',
            'label' => 'ناهار',
        ]);
        StaffTimeOff::create([
            'staff_id' => $staff->id,
            'date' => $this->date,
            'start_time' => '11:00',
            'end_time' => '12:00',
            'reason' => 'جلسه آموزشی',
            'created_at' => now(),
        ]);

        $this->actingAs($this->owner, 'sanctum')
            ->getJson("/api/v1/booking-v4/policy?service_id={$service->id}&staff_id={$staff->id}&date={$this->date}")
            ->assertOk()
            ->assertJsonCount(2, 'breaks');

        // Holiday exception closes the day and becomes the rule source.
        Holiday::create(['name' => 'روز تعطیل آزمایشی', 'date' => $this->date]);

        $this->actingAs($this->owner, 'sanctum')
            ->getJson("/api/v1/booking-v4/policy?service_id={$service->id}&staff_id={$staff->id}&date={$this->date}")
            ->assertOk()
            ->assertJsonPath('is_closed', true)
            ->assertJsonPath('rule_source', 'EXCEPTION');

        // Non-working weekday closes the day from the STAFF layer.
        $otherDate = '2026-12-27';
        StaffSchedule::create([
            'staff_id' => $staff->id,
            'day_of_week' => $this->dayName($otherDate),
            'start_time' => '09:00',
            'end_time' => '17:00',
            'is_working' => false,
        ]);

        $this->actingAs($this->owner, 'sanctum')
            ->getJson("/api/v1/booking-v4/policy?service_id={$service->id}&staff_id={$staff->id}&date={$otherDate}")
            ->assertOk()
            ->assertJsonPath('is_closed', true)
            ->assertJsonPath('rule_source', 'STAFF');
    }

    public function test_slots_return_full_slots_and_hold_metadata(): void
    {
        $contact = $this->makeContact();
        $service = Service::create([
            'name' => 'ویزیت کوتاه',
            'duration_minutes' => 30,
            'buffer_minutes' => 0,
            'buffer_before_minutes' => 0,
            'buffer_after_minutes' => 0,
            'capacity_per_slot' => 1,
            'price' => 500000,
            'is_active' => true,
        ]);
        $staff = $this->makeStaffWithSchedule($this->date, '09:00', '11:00');

        $booked = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/appointments', [
                'contact_id' => $contact->id,
                'service_id' => $service->id,
                'staff_id' => $staff->id,
                'starts_at' => "{$this->date} 10:00:00",
            ])
            ->assertCreated();

        $slots = $this->actingAs($this->owner, 'sanctum')
            ->getJson("/api/v1/booking-v4/slots?service_id={$service->id}&staff_id={$staff->id}&date={$this->date}")
            ->assertOk()
            ->assertJsonPath('is_closed', false)
            ->assertJsonPath('rule_source', 'STAFF')
            ->json('slots');

        $byTime = collect($slots)->keyBy('start_time');
        $this->assertTrue($byTime['09:00']['available']);
        $this->assertSame(1, $byTime['09:00']['remaining_capacity']);

        // The booked 10:00 slot is still returned, flagged as full (not hidden).
        $this->assertFalse($byTime['10:00']['available']);
        $this->assertTrue($byTime['10:00']['is_full']);
        $this->assertSame(0, $byTime['10:00']['remaining_capacity']);
        $this->assertNotNull($byTime['10:00']['reason']);

        // Booking another appointment into the already-full slot is rejected.
        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/appointments', [
                'contact_id' => $contact->id,
                'service_id' => $service->id,
                'staff_id' => $staff->id,
                'starts_at' => "{$this->date} 10:00:00",
            ])
            ->assertStatus(422);

        // Holding the 09:00 slot exposes hold metadata and blocks the slot.
        $holdRes = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/booking-v4/holds', [
                'service_id' => $service->id,
                'staff_id' => $staff->id,
                'starts_at' => $byTime['09:00']['starts_at'],
                'contact_id' => $contact->id,
                'ttl_minutes' => 5,
            ])
            ->assertCreated();

        $this->assertNotEmpty($holdRes->json('data.token'));
        $this->assertNotEmpty($holdRes->json('data.expires_at'));

        $afterHold = collect($this->actingAs($this->owner, 'sanctum')
            ->getJson("/api/v1/booking-v4/slots?service_id={$service->id}&staff_id={$staff->id}&date={$this->date}")
            ->assertOk()
            ->json('slots'))->keyBy('start_time');

        $this->assertFalse($afterHold['09:00']['available']);
        $this->assertSame(1, $afterHold['09:00']['held_count']);
        $this->assertNotEmpty($afterHold['09:00']['hold_expires_at']);
        $this->assertStringContainsString('قفل', (string) $afterHold['09:00']['reason']);

        // Closed day returns no slots and an explanation.
        Holiday::create(['name' => 'تعطیلی', 'date' => $this->date]);
        $this->actingAs($this->owner, 'sanctum')
            ->getJson("/api/v1/booking-v4/slots?service_id={$service->id}&staff_id={$staff->id}&date={$this->date}")
            ->assertOk()
            ->assertJsonPath('is_closed', true)
            ->assertJsonCount(0, 'slots');
    }

    public function test_service_intake_form_schema_and_appointment_form_responses_are_persisted(): void
    {
        $contact = $this->makeContact();
        $staff = $this->makeStaffWithSchedule($this->date, '09:00', '17:00');

        $serviceRes = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/services', [
                'name' => 'مشاوره با فرم پذیرش',
                'duration_minutes' => 30,
                'buffer_minutes' => 5,
                'buffer_before_minutes' => 5,
                'buffer_after_minutes' => 10,
                'capacity_per_slot' => 2,
                'capacity_per_day' => 8,
                'price' => 800000,
                'booking_form_schema' => [
                    ['label' => 'حساسیت دارویی', 'type' => 'text', 'required' => true],
                    ['label' => 'شرح مشکل', 'type' => 'textarea', 'required' => false],
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('service.capacity_per_slot', 2)
            ->assertJsonPath('service.capacity_per_day', 8);

        $serviceId = (int) $serviceRes->json('service.id');
        $service = Service::findOrFail($serviceId);
        $this->assertCount(2, $service->booking_form_schema);

        $appointmentRes = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/appointments', [
                'contact_id' => $contact->id,
                'service_id' => $serviceId,
                'staff_id' => $staff->id,
                'starts_at' => "{$this->date} 11:00:00",
                'notes' => 'نوبت آزمایشی',
                'form_responses' => [
                    'حساسیت دارویی' => 'پنی‌سیلین',
                    'شرح مشکل' => 'درد خفیف',
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('appointment.form_responses.حساسیت دارویی', 'پنی‌سیلین');

        $appointment = Appointment::findOrFail((int) $appointmentRes->json('appointment.id'));
        $this->assertSame('پنی‌سیلین', $appointment->form_responses['حساسیت دارویی']);
    }

    public function test_waitlist_entries_are_ordered_by_priority(): void
    {
        $contactA = $this->makeContact('مریم', '09121110001');
        $contactB = $this->makeContact('علی', '09121110002');
        $service = Service::create([
            'name' => 'مشاوره',
            'duration_minutes' => 30,
            'price' => 500000,
            'is_active' => true,
        ]);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/booking-v4/waitlists', [
                'contact_id' => $contactA->id,
                'service_id' => $service->id,
                'preferred_date' => $this->date,
                'priority' => 2,
            ])
            ->assertCreated()
            ->assertJsonPath('data.priority', 2);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/booking-v4/waitlists', [
                'contact_id' => $contactB->id,
                'service_id' => $service->id,
                'preferred_date' => $this->date,
                'priority' => 9,
            ])
            ->assertCreated();

        $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/booking-v4/waitlists')
            ->assertOk()
            ->assertJsonPath('data.0.priority', 9)
            ->assertJsonPath('data.1.priority', 2);
    }
}
