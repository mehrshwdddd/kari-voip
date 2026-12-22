<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\User;
use App\Services\Licensing\LicenseVerifierService;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

final class Phase1HardeningTest extends TestCase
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

    public function test_weak_passwords_are_rejected_and_strong_passwords_revoke_existing_sessions(): void
    {
        $owner = $this->makeUser('owner');

        $this->actingAs($owner, 'sanctum')->postJson('/api/v1/users', [
            'name' => 'کاربر ضعیف',
            'email' => 'weak@test.local',
            'password' => 'secret1234',
            'role' => 'receptionist',
        ])->assertStatus(422);

        $created = $this->actingAs($owner, 'sanctum')->postJson('/api/v1/users', [
            'name' => 'کاربر قوی',
            'email' => 'strong@test.local',
            'password' => 'Strong#Pass1234',
            'role' => 'receptionist',
        ])->assertCreated();

        $userId = (int) $created->json('user.id');
        $user = User::findOrFail($userId);
        $user->createToken('existing-session');

        $this->actingAs($owner, 'sanctum')
            ->postJson("/api/v1/users/{$userId}/reset-password", ['password' => 'weakpass'])
            ->assertStatus(422);

        $this->actingAs($owner, 'sanctum')
            ->postJson("/api/v1/users/{$userId}/reset-password", ['password' => 'Reset#Pass12345'])
            ->assertOk();

        // Administrative reset must invalidate all existing tokens
        $this->assertSame(0, DB::table('personal_access_tokens')->where('tokenable_id', $userId)->count());
    }

    public function test_two_factor_secret_is_encrypted_at_rest(): void
    {
        $owner = $this->makeUser('owner');
        $token = $owner->createToken('2fa-enroll')->plainTextToken;

        $secret = (string) $this->withToken($token)
            ->postJson('/api/v1/auth/2fa/enable')
            ->assertOk()
            ->json('secret');

        $this->assertNotSame('', $secret);

        $raw = (string) DB::table('users')->where('id', $owner->id)->value('two_factor_secret');
        $this->assertNotSame($secret, $raw);
        $this->assertStringNotContainsString($secret, $raw);
        $this->assertSame($secret, Crypt::decryptString($raw));
        $this->assertSame($secret, $owner->fresh()->two_factor_secret);
    }

    public function test_pagination_page_size_is_clamped(): void
    {
        $owner = $this->makeUser('owner');

        $huge = $this->actingAs($owner, 'sanctum')->getJson('/api/v1/contacts?per_page=5000')->assertOk();
        $this->assertSame(100, (int) $huge->json('per_page'));

        $zero = $this->actingAs($owner, 'sanctum')->getJson('/api/v1/contacts?per_page=0')->assertOk();
        $this->assertSame(1, (int) $zero->json('per_page'));
    }

    public function test_license_verifier_rejects_missing_or_wrong_public_keys(): void
    {
        $verifier = new LicenseVerifierService;
        $keys = LicenseVerifierService::generateKeyPair();
        $otherKeys = LicenseVerifierService::generateKeyPair();

        $token = LicenseVerifierService::signPayload([
            'tier' => 'enterprise',
            'expires_at' => now()->addMonth()->toDateString(),
            'domain' => 'clinic.example',
        ], $keys['secret_key']);

        $this->assertFalse($verifier->verify($token, '', 'clinic.example')['valid']);
        $this->assertFalse($verifier->verify($token, 'not-a-valid-key', 'clinic.example')['valid']);
        $this->assertFalse($verifier->verify($token, $otherKeys['public_key'], 'clinic.example')['valid']);
        $this->assertTrue($verifier->verify($token, $keys['public_key'], 'clinic.example')['valid']);
    }

    public function test_emr_access_is_role_and_branch_isolated_and_audit_logged(): void
    {
        $branchA = Branch::create(['name' => 'شعبه الف', 'code' => 'EMR-A']);
        $branchB = Branch::create(['name' => 'شعبه ب', 'code' => 'EMR-B']);

        $patientA = Contact::create(['branch_id' => $branchA->id, 'first_name' => 'بیمار', 'last_name' => 'الف', 'phone_primary' => '09120001001']);
        $patientB = Contact::create(['branch_id' => $branchB->id, 'first_name' => 'بیمار', 'last_name' => 'ب', 'phone_primary' => '09120001002']);

        $doctorA = $this->makeUser('doctor', ['branch_id' => $branchA->id]);
        $receptionist = $this->makeUser('receptionist', ['branch_id' => $branchA->id]);

        // Receptionist has no EMR permission
        $this->actingAs($receptionist, 'sanctum')
            ->getJson("/api/v1/patients/{$patientA->id}/clinical-visits")
            ->assertForbidden();

        // Doctor of another branch is blocked
        $this->actingAs($doctorA, 'sanctum')
            ->getJson("/api/v1/patients/{$patientB->id}/clinical-visits")
            ->assertForbidden();

        // Same-branch doctor succeeds and the access is logged
        $this->actingAs($doctorA, 'sanctum')
            ->getJson("/api/v1/patients/{$patientA->id}/clinical-visits")
            ->assertOk();

        $this->assertDatabaseHas('patient_access_logs', [
            'contact_id' => $patientA->id,
            'user_id' => $doctorA->id,
            'action' => 'clinical_view',
            'resource_type' => 'clinical_visits',
        ]);

        // Clinical note can be created and is audit logged
        $visit = $this->actingAs($doctorA, 'sanctum')
            ->postJson("/api/v1/patients/{$patientA->id}/clinical-visits", [
                'chief_complaint' => 'سردرد',
                'diagnosis' => 'میگرن',
            ])
            ->assertCreated();

        $this->assertDatabaseHas('patient_access_logs', [
            'contact_id' => $patientA->id,
            'user_id' => $doctorA->id,
            'action' => 'edit',
            'resource_type' => 'clinical_visit',
            'resource_id' => (int) $visit->json('data.id'),
        ]);
    }

    public function test_invoice_payment_rejects_overpayment_and_payments_after_settlement(): void
    {
        $owner = $this->makeUser('owner');
        $contact = Contact::create(['first_name' => 'مشتری', 'last_name' => 'پرداخت', 'phone_primary' => '09120002001']);

        $invoice = Invoice::create([
            'invoice_number' => 'INV-PAY-CAP-1',
            'contact_id' => $contact->id,
            'status' => 'sent',
            'is_proforma' => false,
            'issue_date' => now()->toDateString(),
            'due_date' => now()->addDays(10)->toDateString(),
            'total_amount' => '100000.00',
            'paid_amount' => '0.00',
            'remaining_amount' => '100000.00',
        ]);

        $this->actingAs($owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoice->id}/payment", [
                'amount' => 150000,
                'method' => 'cash',
            ])
            ->assertStatus(422);

        $this->actingAs($owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoice->id}/payment", [
                'amount' => 100000,
                'method' => 'cash',
            ])
            ->assertCreated();

        $fresh = $invoice->fresh();
        $this->assertSame('0.00', (string) $fresh->remaining_amount);

        // Settled invoice can no longer accept payments
        $this->actingAs($owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$invoice->id}/payment", [
                'amount' => 1,
                'method' => 'cash',
            ])
            ->assertStatus(422);
    }
}
