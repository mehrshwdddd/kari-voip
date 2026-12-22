<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Call;
use App\Models\Contact;
use App\Models\Service;
use App\Models\Staff;
use App\Models\StaffSchedule;
use App\Models\User;
use Carbon\Carbon;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

final class Phase2OpsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);
    }

    private function makeUser(string $role, array $attributes = []): User
    {
        $user = User::factory()->create(['status' => 'active', ...$attributes]);
        $user->assignRole($role);

        return $user;
    }

    public function test_contact_files_are_private_validated_branch_scoped_and_audited(): void
    {
        Storage::fake('local');
        $branchA = Branch::create(['name' => 'شعبه الف', 'code' => 'FILE-A']);
        $branchB = Branch::create(['name' => 'شعبه ب', 'code' => 'FILE-B']);

        $owner = $this->makeUser('owner');
        $managerB = $this->makeUser('branch_manager', ['branch_id' => $branchB->id]);

        $contact = Contact::create([
            'branch_id' => $branchA->id,
            'first_name' => 'بیمار',
            'last_name' => 'پرونده',
            'phone_primary' => '09120003001',
        ]);

        $upload = $this->actingAs($owner, 'sanctum')->postJson("/api/v1/contacts/{$contact->id}/files", [
            'file' => UploadedFile::fake()->create('lab-result.pdf', 100, 'application/pdf'),
        ])->assertCreated();

        $fileId = (int) $upload->json('file.id');
        $path = (string) $upload->json('file.path');
        $this->assertStringStartsWith("contact-files/{$contact->id}/", $path);
        $this->assertStringEndsWith('.pdf', $path);
        Storage::disk('local')->assertExists($path);

        $this->assertDatabaseHas('patient_access_logs', [
            'contact_id' => $contact->id,
            'action' => 'file_upload',
            'resource_type' => 'contact_file',
            'resource_id' => $fileId,
        ]);

        // Disallowed file types are rejected
        $this->actingAs($owner, 'sanctum')->postJson("/api/v1/contacts/{$contact->id}/files", [
            'file' => UploadedFile::fake()->create('shell.php', 5, 'application/x-php'),
        ])->assertStatus(422);

        // Owner can download with safe headers
        $download = $this->actingAs($owner, 'sanctum')
            ->get("/api/v1/contacts/{$contact->id}/files/{$fileId}/download")
            ->assertOk();
        $download->assertHeader('Content-Type', 'application/pdf');
        $download->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->assertStringContainsString('attachment;', (string) $download->headers->get('Content-Disposition'));

        $this->assertDatabaseHas('patient_access_logs', [
            'contact_id' => $contact->id,
            'action' => 'file_download',
            'resource_id' => $fileId,
        ]);

        // Another branch cannot list, download or delete the files
        $this->actingAs($managerB, 'sanctum')->getJson("/api/v1/contacts/{$contact->id}/files")->assertForbidden();
        $this->actingAs($managerB, 'sanctum')->get("/api/v1/contacts/{$contact->id}/files/{$fileId}/download")->assertForbidden();
        $this->actingAs($managerB, 'sanctum')->deleteJson("/api/v1/contacts/{$contact->id}/files/{$fileId}")->assertForbidden();

        // Deleting removes both DB row and stored file
        $this->actingAs($owner, 'sanctum')->deleteJson("/api/v1/contacts/{$contact->id}/files/{$fileId}")->assertOk();
        $this->assertDatabaseMissing('contact_files', ['id' => $fileId]);
        Storage::disk('local')->assertMissing($path);
    }

    public function test_report_export_neutralises_csv_formula_injection_and_is_audited(): void
    {
        $owner = $this->makeUser('owner');

        Call::create([
            'caller_number' => '09120004001',
            'callee_number' => '02188889999',
            'direction' => 'inbound',
            'type' => 'manual',
            'status' => 'ended',
            'disposition' => '=HYPERLINK("http://evil.example","click")',
        ]);

        $response = $this->actingAs($owner, 'sanctum')->get('/api/v1/reports/export?module=calls')->assertOk();
        $response->assertHeader('X-Content-Type-Options', 'nosniff');

        $csv = (string) $response->getContent();
        $this->assertStringNotContainsString(',=HYPERLINK', $csv);
        $this->assertStringContainsString("\"'=HYPERLINK", $csv);

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $owner->id,
            'event_type' => 'report:export',
        ]);
    }

    public function test_appointment_discount_cap_and_configurable_tax_are_enforced(): void
    {
        $owner = $this->makeUser('owner');
        $receptionist = $this->makeUser('receptionist');

        $role = Role::findByName('receptionist', 'sanctum');
        $role->forceFill(['max_discount_percent' => 10])->save();

        $contact = Contact::create([
            'first_name' => 'مراجع',
            'last_name' => 'تخفیف',
            'phone_primary' => '09120005001',
        ]);

        $service = Service::create([
            'name' => 'ویزیت عمومی',
            'duration_minutes' => 30,
            'price' => 100000,
            'is_active' => true,
        ]);

        $staff = Staff::create(['name' => 'دکتر تست', 'is_active' => true]);

        $day = Carbon::now('Asia/Tehran')->addDays(2);
        while (strtolower($day->englishDayOfWeek) !== 'saturday') {
            $day->addDay();
        }

        StaffSchedule::create([
            'staff_id' => $staff->id,
            'day_of_week' => 'saturday',
            'start_time' => '09:00',
            'end_time' => '17:00',
            'is_working' => true,
        ]);

        $startsAt = $day->toDateString().' 10:00:00';

        // 50% discount exceeds the role cap of 10%
        $this->actingAs($receptionist, 'sanctum')->postJson('/api/v1/appointments', [
            'contact_id' => $contact->id,
            'service_id' => $service->id,
            'staff_id' => $staff->id,
            'starts_at' => $startsAt,
            'discount' => 50000,
        ])->assertForbidden();

        // Within cap: discount 5000, taxable 95000, 9% tax = 8550, total = 103550
        $res = $this->actingAs($receptionist, 'sanctum')->postJson('/api/v1/appointments', [
            'contact_id' => $contact->id,
            'service_id' => $service->id,
            'staff_id' => $staff->id,
            'starts_at' => $startsAt,
            'discount' => 5000,
        ])->assertCreated();

        $this->assertSame('8550.00', (string) $res->json('appointment.tax'));
        $this->assertSame('103550.00', (string) $res->json('appointment.total_amount'));

        // Tax rate comes from configuration, not a hard-coded constant
        config(['voicereach.tax_percent' => 10]);
        $contact2 = Contact::create(['first_name' => 'مراجع', 'last_name' => 'دوم', 'phone_primary' => '09120005002']);
        $res2 = $this->actingAs($owner, 'sanctum')->postJson('/api/v1/appointments', [
            'contact_id' => $contact2->id,
            'service_id' => $service->id,
            'staff_id' => $staff->id,
            'starts_at' => $day->toDateString().' 11:00:00',
        ])->assertCreated();
        $this->assertSame('10000.00', (string) $res2->json('appointment.tax'));
    }

    public function test_health_probe_reports_storage_disk_check(): void
    {
        $res = $this->getJson('/api/v1/health')->assertOk();
        $res->assertJsonPath('status', 'ok');
        $res->assertJsonPath('checks.storage_disk', true);
        $res->assertJsonPath('checks.database', true);
    }
}
