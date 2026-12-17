<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\AppointmentReminder;
use App\Models\BookingWaitlist;
use App\Models\Contact;
use App\Models\Service;
use App\Models\Staff;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class Phase3ProductTest extends TestCase
{
    use RefreshDatabase;

    public function test_cancelling_appointment_cancels_reminders_and_notifies_waitlist(): void
    {
        $this->seed(RoleAndPermissionSeeder::class);

        $owner = User::factory()->create(['status' => 'active']);
        $owner->assignRole('owner');

        $patient = Contact::create([
            'first_name' => 'سارا',
            'last_name' => 'احمدی',
            'phone_primary' => '09121112233',
        ]);

        $waiting = Contact::create([
            'first_name' => 'امیر',
            'last_name' => 'رضایی',
            'phone_primary' => '09124445566',
        ]);

        $service = Service::create([
            'name' => 'مشاوره',
            'duration_minutes' => 30,
            'price' => 500000,
            'is_active' => true,
        ]);

        $staff = Staff::create(['name' => 'دکتر نادری', 'title' => 'متخصص', 'is_active' => true]);

        $startsAt = now()->addDays(2)->setTime(10, 0);

        $appointment = Appointment::create([
            'contact_id' => $patient->id,
            'service_id' => $service->id,
            'staff_id' => $staff->id,
            'status' => 'confirmed',
            'starts_at' => $startsAt,
            'ends_at' => $startsAt->copy()->addMinutes(30),
            'duration_minutes' => 30,
            'price' => 500000,
            'total_amount' => 500000,
        ]);

        AppointmentReminder::create([
            'appointment_id' => $appointment->id,
            'channel' => 'sms',
            'type' => '24h',
            'scheduled_at' => $startsAt->copy()->subDay(),
            'status' => 'pending',
            'message' => 'یادآور',
        ]);

        $waitlist = BookingWaitlist::create([
            'contact_id' => $waiting->id,
            'service_id' => $service->id,
            'staff_id' => $staff->id,
            'preferred_date' => $startsAt->toDateString(),
            'status' => 'waiting',
        ]);

        $this->actingAs($owner, 'sanctum')
            ->deleteJson("/api/v1/appointments/{$appointment->id}")
            ->assertOk();

        $this->assertSame('cancelled', Appointment::withTrashed()->find($appointment->id)->status);
        $this->assertSame('cancelled', AppointmentReminder::where('appointment_id', $appointment->id)->first()->status);
        $this->assertSame('notified', $waitlist->fresh()->status);
        $this->assertNotNull($waitlist->fresh()->notified_at);

        $this->assertDatabaseHas('message_logs', [
            'to_address' => '09124445566',
            'reference_type' => 'waitlist',
            'reference_id' => $waitlist->id,
        ]);
    }
}
