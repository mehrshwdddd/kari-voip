<?php

namespace Tests\Feature;

use App\Enums\RoleEnum;
use App\Models\Appointment;
use App\Models\Call;
use App\Models\ClinicalResource;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\PatientAccessLog;
use App\Models\Service;
use App\Models\Staff;
use App\Models\StaffSchedule;
use App\Models\Task;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class MedicalOSTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private User $doctor;

    private User $receptionist;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);

        $this->owner = User::factory()->create(['email' => 'owner-med@test.local']);
        $this->owner->assignRole(RoleEnum::OWNER->value);

        $this->doctor = User::factory()->create(['email' => 'doctor-med@test.local']);
        $this->doctor->assignRole('doctor');

        $this->receptionist = User::factory()->create(['email' => 'recep-med@test.local']);
        $this->receptionist->assignRole(RoleEnum::RECEPTIONIST->value);
    }

    public function test_modular_facility_profiles_switch_between_solo_clinic_and_hospital(): void
    {
        $this->actingAs($this->owner, 'sanctum')
            ->putJson('/api/v1/facility/profile', [
                'facility_profile' => 'hospital',
            ])
            ->assertOk()
            ->assertJsonPath('data.facility_profile', 'hospital')
            ->assertJsonPath('data.modules.beds_and_or_enabled', true);

        $this->actingAs($this->owner, 'sanctum')
            ->putJson('/api/v1/facility/profile', [
                'facility_profile' => 'solo_doctor',
            ])
            ->assertOk()
            ->assertJsonPath('data.modules.beds_and_or_enabled', false)
            ->assertJsonPath('data.modules.multi_branch_enabled', false);
    }

    public function test_light_emr_isolates_clinical_data_from_receptionist_and_logs_doctor_access(): void
    {
        $patient = Contact::create([
            'first_name' => 'زهرا',
            'last_name' => 'کریمی',
            'phone_primary' => '09121002030',
        ]);

        // Receptionist MUST get 403 Forbidden on clinical visits!
        $this->actingAs($this->receptionist, 'sanctum')
            ->getJson("/api/v1/patients/{$patient->id}/clinical-visits")
            ->assertForbidden();

        // Doctor creates clinical visit -> succeeds and creates audit log
        $visitRes = $this->actingAs($this->doctor, 'sanctum')
            ->postJson("/api/v1/patients/{$patient->id}/clinical-visits", [
                'chief_complaint' => 'درد شدید دندان آسیاب پایین',
                'diagnosis' => 'پوسیدگی عمیق',
                'treatment_plan' => 'درمان ریشه در دو جلسه',
            ])
            ->assertCreated()
            ->assertJsonPath('data.version', 1);

        $visitId = (int) $visitRes->json('data.id');

        // Updating clinical visit increments version to 2
        $this->actingAs($this->doctor, 'sanctum')
            ->putJson("/api/v1/clinical-visits/{$visitId}", [
                'diagnosis' => 'پوسیدگی عمیق تاییدشده با رادیوگرافی',
            ])
            ->assertOk()
            ->assertJsonPath('data.version', 2);

        // Doctor viewing EMR logs clinical_view in patient_access_logs
        $this->actingAs($this->doctor, 'sanctum')
            ->getJson("/api/v1/patients/{$patient->id}/clinical-visits")
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->assertGreaterThanOrEqual(3, PatientAccessLog::where('contact_id', $patient->id)->count());
    }

    public function test_clinical_resources_atomic_slot_hold_consumption_and_live_reception_queue_auto_proforma(): void
    {
        $patient = Contact::create([
            'first_name' => 'حسین',
            'last_name' => 'نادری',
            'phone_primary' => '09124445566',
        ]);

        $service = Service::create([
            'name' => 'جراحی سرپایی',
            'duration_minutes' => 45,
            'price' => 4500000,
            'is_active' => true,
        ]);

        $staff = Staff::create(['name' => 'دکتر شریفی', 'title' => 'جراح', 'is_active' => true]);

        $startsAt = now()->addHours(2)->startOfHour();
        StaffSchedule::create([
            'staff_id' => $staff->id,
            'day_of_week' => strtolower($startsAt->englishDayOfWeek),
            'start_time' => '00:00',
            'end_time' => '23:59',
            'is_working' => true,
        ]);

        // Create Hospital Operating Room & Bed resources
        $orRes = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/clinical-resources', [
                'name' => 'اتاق عمل ۱',
                'resource_type' => 'operating_room',
                'department' => 'جراحی',
            ])
            ->assertCreated();
        $orId = (int) $orRes->json('data.id');

        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/clinical-resources', [
                'name' => 'تخت بستری ۱۰۱',
                'resource_type' => 'bed',
                'department' => 'بخش ۱',
            ])
            ->assertCreated();

        // Hold a slot and atomically confirm appointment from Hold Token
        $holdRes = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/booking-v4/holds', [
                'service_id' => $service->id,
                'staff_id' => $staff->id,
                'starts_at' => $startsAt->toIso8601String(),
                'contact_id' => $patient->id,
            ])
            ->assertCreated();

        $holdToken = (string) $holdRes->json('data.token');

        $confirmRes = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/booking-v4/confirm-hold', [
                'hold_token' => $holdToken,
                'contact_id' => $patient->id,
                'clinical_resource_id' => $orId,
                'visit_type' => 'procedure',
            ])
            ->assertCreated();

        $apptId = (int) $confirmRes->json('data.id');

        // Reusing the same consumed hold token MUST fail with 409 Conflict!
        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/booking-v4/confirm-hold', [
                'hold_token' => $holdToken,
                'contact_id' => $patient->id,
            ])
            ->assertStatus(409);

        // Live Reception Queue transitions: waiting -> in_visit (occupies OR) -> ready_for_payment (auto-creates Proforma!)
        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/reception-queue/{$apptId}/transition", ['queue_status' => 'waiting'])
            ->assertOk();

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/reception-queue/{$apptId}/transition", ['queue_status' => 'in_visit'])
            ->assertOk();
        $this->assertSame('occupied', ClinicalResource::find($orId)->status);

        $payRes = $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/reception-queue/{$apptId}/transition", ['queue_status' => 'ready_for_payment'])
            ->assertOk();

        $this->assertNotNull($payRes->json('proforma_invoice.id'));
        $this->assertSame(1, Invoice::where('appointment_id', $apptId)->where('is_proforma', true)->count());
    }

    public function test_missed_call_auto_creates_follow_up_task_ai_safety_guard_and_8_kpis(): void
    {
        $patient = Contact::create([
            'first_name' => 'نگار',
            'last_name' => 'حسینی',
            'phone_primary' => '09127770011',
        ]);

        // Missed inbound call automatically creates a high-priority follow-up task!
        $call = Call::create([
            'direction' => 'inbound',
            'caller_number' => '09127770011',
            'callee_number' => '02191001234',
            'status' => 'missed',
            'contact_id' => $patient->id,
        ]);

        $this->assertSame(1, Task::where('call_id', $call->id)->where('task_type', 'follow_up')->count());

        // AI Clinical Safety Guard blocks emergencies & prescription requests
        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/medical/ai/safety-check', [
                'message' => 'درد قفسه سینه و تنگی نفس شدید دارم',
            ])
            ->assertOk()
            ->assertJsonPath('data.safe_for_ai', false)
            ->assertJsonPath('data.action', 'handoff_emergency');

        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/medical/ai/safety-check', [
                'message' => 'چه دارویی بخورم برای عفونت؟',
            ])
            ->assertOk()
            ->assertJsonPath('data.safe_for_ai', false)
            ->assertJsonPath('data.action', 'block_clinical_advice');

        // Domestic Iranian Messenger (Bale / Eitaa)
        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/medical/messengers/send', [
                'channel' => 'bale',
                'chat_id' => '99887766',
                'body' => 'یادآوری نوبت فردا ساعت ۱۰ صبح',
                'contact_id' => $patient->id,
            ])
            ->assertCreated();

        // 8 Medical KPIs endpoint returns all 8 real KPIs
        $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/medical/kpis')
            ->assertOk()
            ->assertJsonStructure([
                'kpis' => [
                    'missed_call_rate',
                    'booking_conversion_rate',
                    'no_show_rate',
                    'slot_utilization_rate',
                    'patient_retention_rate',
                    'revenue_per_patient',
                    'avg_wait_time_minutes',
                    'collection_rate',
                ],
            ]);
    }
}
