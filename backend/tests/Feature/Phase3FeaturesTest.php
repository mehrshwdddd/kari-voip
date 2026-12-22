<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Call;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\Service;
use App\Models\User;
use App\Services\Licensing\LicenseVerifierService;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

final class Phase3FeaturesTest extends TestCase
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

    private function makeInvoice(Contact $contact, float $total = 100000): Invoice
    {
        return Invoice::create([
            'invoice_number' => 'INV-P3-'.uniqid(),
            'contact_id' => $contact->id,
            'status' => 'sent',
            'is_proforma' => false,
            'issue_date' => now()->toDateString(),
            'due_date' => now()->addDays(10)->toDateString(),
            'total_amount' => number_format($total, 2, '.', ''),
            'paid_amount' => '0.00',
            'remaining_amount' => number_format($total, 2, '.', ''),
        ]);
    }

    public function test_insurance_coverage_is_capped_and_applied_to_invoice(): void
    {
        $owner = $this->makeUser('owner');

        $insurance = $this->actingAs($owner, 'sanctum')->postJson('/api/v1/insurances', [
            'name' => 'بیمه تکمیلی',
            'code' => 'complementary',
            'coverage_percent' => 70,
            'max_coverage_amount' => 50000,
        ])->assertCreated();

        $insuranceId = (int) $insurance->json('data.id');

        $contact = Contact::create(['first_name' => 'بیمار', 'last_name' => 'بیمه‌ای', 'phone_primary' => '09120006001']);

        // Applying without a policy on the contact must fail
        $invoiceNoPolicy = $this->makeInvoice($contact, 100000);
        $this->actingAs($owner, 'sanctum')->postJson("/api/v1/invoices/{$invoiceNoPolicy->id}/apply-insurance", [
            'insurance_id' => $insuranceId,
        ])->assertStatus(422);

        $this->actingAs($owner, 'sanctum')->postJson("/api/v1/contacts/{$contact->id}/insurance", [
            'insurance_id' => $insuranceId,
            'policy_number' => 'POL-001',
        ])->assertCreated();

        // 70% of 100,000 = 70,000 but capped at max_coverage 50,000
        $invoice = $this->makeInvoice($contact, 100000);
        $res = $this->actingAs($owner, 'sanctum')->postJson("/api/v1/invoices/{$invoice->id}/apply-insurance", [
            'insurance_id' => $insuranceId,
        ])->assertOk();

        $this->assertSame('50000.00', (string) $res->json('data.insurance_coverage_amount'));
        $this->assertSame('50000.00', (string) $res->json('data.remaining_amount'));
        $this->assertSame($insuranceId, (int) $res->json('data.insurance_id'));

        // 70% of 40,000 = 28,000 (below the cap)
        $small = $this->makeInvoice($contact, 40000);
        $res2 = $this->actingAs($owner, 'sanctum')->postJson("/api/v1/invoices/{$small->id}/apply-insurance", [
            'insurance_id' => $insuranceId,
        ])->assertOk();
        $this->assertSame('28000.00', (string) $res2->json('data.insurance_coverage_amount'));
        $this->assertSame('12000.00', (string) $res2->json('data.remaining_amount'));
    }

    public function test_loyalty_points_are_awarded_on_payment_and_redeemed_with_balance_guard(): void
    {
        $owner = $this->makeUser('owner');
        $branchA = Branch::create(['name' => 'الف', 'code' => 'LOY-A']);
        $branchB = Branch::create(['name' => 'ب', 'code' => 'LOY-B']);
        $managerB = $this->makeUser('branch_manager', ['branch_id' => $branchB->id]);

        $contact = Contact::create([
            'branch_id' => $branchA->id,
            'first_name' => 'مشتری',
            'last_name' => 'وفادار',
            'phone_primary' => '09120007001',
            'loyalty_points' => 0,
        ]);

        $this->actingAs($owner, 'sanctum')->postJson("/api/v1/contacts/{$contact->id}/loyalty/earn", [
            'points' => 100,
            'reason' => 'معرفی دوست',
        ])->assertCreated()->assertJsonPath('points_balance', 100);

        $this->actingAs($owner, 'sanctum')->postJson("/api/v1/contacts/{$contact->id}/loyalty/redeem", [
            'points' => 40,
            'reason' => 'تخفیف نوبت',
        ])->assertOk()->assertJsonPath('points_balance', 60);

        // Over-redeem is rejected
        $this->actingAs($owner, 'sanctum')->postJson("/api/v1/contacts/{$contact->id}/loyalty/redeem", [
            'points' => 999,
        ])->assertStatus(422);

        // Other branch cannot touch this customer's points
        $this->actingAs($managerB, 'sanctum')->postJson("/api/v1/contacts/{$contact->id}/loyalty/earn", [
            'points' => 10,
            'reason' => 'غیرمجاز',
        ])->assertForbidden();

        // Paying a 100,000 invoice awards 10 points (1 point per 10,000)
        $invoice = $this->makeInvoice($contact, 100000);
        $this->actingAs($owner, 'sanctum')->postJson("/api/v1/invoices/{$invoice->id}/payment", [
            'amount' => 100000,
            'method' => 'cash',
        ])->assertCreated();

        $this->assertSame(70, (int) $contact->fresh()->loyalty_points);
        $this->assertDatabaseHas('loyalty_transactions', [
            'contact_id' => $contact->id,
            'type' => 'earn',
            'points' => 10,
            'reference_type' => 'payment',
        ]);

        $history = $this->actingAs($owner, 'sanctum')
            ->getJson("/api/v1/contacts/{$contact->id}/loyalty")
            ->assertOk();
        $history->assertJsonPath('points_balance', 70);
    }

    public function test_structured_treatment_plan_is_clinical_role_scoped_and_completes(): void
    {
        $branchA = Branch::create(['name' => 'شعبه الف', 'code' => 'TP-A']);
        $branchB = Branch::create(['name' => 'شعبه ب', 'code' => 'TP-B']);

        $doctorA = $this->makeUser('doctor', ['branch_id' => $branchA->id]);
        $doctorB = $this->makeUser('doctor', ['branch_id' => $branchB->id]);
        $receptionist = $this->makeUser('receptionist', ['branch_id' => $branchA->id]);

        $contact = Contact::create([
            'branch_id' => $branchA->id,
            'first_name' => 'بیمار',
            'last_name' => 'درمان',
            'phone_primary' => '09120008001',
        ]);

        $service = Service::create(['name' => 'ترمیم', 'duration_minutes' => 45, 'price' => 500000, 'is_active' => true]);

        $payload = [
            'title' => 'طرح درمان دندان ۱۶',
            'items' => [
                ['procedure_name' => 'ترمیم کامپوزیت', 'tooth_number' => '16', 'service_id' => $service->id, 'price' => 500000],
                ['procedure_name' => 'جرم‌گیری', 'tooth_number' => null, 'price' => 200000],
            ],
        ];

        // Receptionist and other-branch doctor are blocked
        $this->actingAs($receptionist, 'sanctum')->postJson("/api/v1/contacts/{$contact->id}/treatment-plans", $payload)->assertForbidden();
        $this->actingAs($doctorB, 'sanctum')->postJson("/api/v1/contacts/{$contact->id}/treatment-plans", $payload)->assertForbidden();

        $res = $this->actingAs($doctorA, 'sanctum')
            ->postJson("/api/v1/contacts/{$contact->id}/treatment-plans", $payload)
            ->assertCreated();

        $this->assertSame('700000.00', (string) $res->json('data.total_amount'));
        $this->assertCount(2, $res->json('data.items'));

        $items = $res->json('data.items');
        $this->actingAs($doctorA, 'sanctum')->putJson("/api/v1/treatment-plan-items/{$items[0]['id']}", ['status' => 'completed'])
            ->assertOk();
        $second = $this->actingAs($doctorA, 'sanctum')->putJson("/api/v1/treatment-plan-items/{$items[1]['id']}", ['status' => 'completed'])
            ->assertOk();
        $second->assertJsonPath('plan_status', 'completed');
    }

    public function test_call_qa_uses_external_service_when_configured_and_fails_closed(): void
    {
        $owner = $this->makeUser('owner');
        $contact = Contact::create(['first_name' => 'تماس', 'last_name' => 'تست', 'phone_primary' => '09120009001']);

        $call = Call::create([
            'caller_number' => '09120009001',
            'callee_number' => '02188889999',
            'contact_id' => $contact->id,
            'direction' => 'outbound',
            'type' => 'manual',
            'status' => 'ended',
            'duration_seconds' => 120,
            'disposition' => 'answered',
            'disposition_note' => 'مشتری از توضیحات راضی بود.',
        ]);

        // Local heuristic mode when no external service is configured
        $local = $this->actingAs($owner, 'sanctum')->postJson("/api/v1/calls/{$call->id}/qa")
            ->assertCreated();
        $this->assertSame('heuristic_local', $local->json('data.engine'));
        $this->assertSame(100, (int) $local->json('data.score'));

        // External LLM/ASR service mode
        config([
            'services.ai_qa.endpoint' => 'https://llm.example.test/qa',
            'services.ai_qa.api_key' => 'test-key',
        ]);
        Http::fake([
            'https://llm.example.test/qa' => Http::sequence()
                ->push([
                    'score' => 88,
                    'criteria' => ['empathy' => true, 'resolution' => true],
                    'summary' => 'تماس خوب بود.',
                    'engine' => 'llm_v1',
                ], 200)
                ->push(['error' => 'down'], 500),
        ]);

        $external = $this->actingAs($owner, 'sanctum')->postJson("/api/v1/calls/{$call->id}/qa", [
            'transcript' => 'سلام، چطور می‌توانم کمک کنم؟',
        ])->assertCreated();
        $this->assertSame('llm_v1', $external->json('data.engine'));
        $this->assertSame(88, (int) $external->json('data.score'));
        Http::assertSent(fn ($request) => $request->hasHeader('Authorization', 'Bearer test-key'));

        // External failure must return 502, never a fabricated score
        $failure = $this->actingAs($owner, 'sanctum')->postJson("/api/v1/calls/{$call->id}/qa")->assertStatus(502);
        $this->assertFalse($failure->json('success'));
    }

    public function test_plan_user_limit_is_enforced_from_signed_license(): void
    {
        $owner = $this->makeUser('owner');
        $keys = LicenseVerifierService::generateKeyPair();
        $token = LicenseVerifierService::signPayload([
            'tier' => 'starter',
            'max_agents' => 2,
            'features' => ['*'],
            'expires_at' => now()->addMonth()->toDateString(),
        ], $keys['secret_key']);

        config([
            'voicereach.license.enforce' => true,
            'voicereach.license.public_key' => $keys['public_key'],
            'voicereach.license.key' => $token,
            'voicereach.license.domain' => null,
        ]);

        $this->actingAs($owner, 'sanctum')->postJson('/api/v1/users', [
            'name' => 'کاربر دوم',
            'email' => 'seat2@test.local',
            'password' => 'Strong#Pass1234',
            'role' => 'receptionist',
        ])->assertCreated();

        $res = $this->actingAs($owner, 'sanctum')->postJson('/api/v1/users', [
            'name' => 'کاربر سوم',
            'email' => 'seat3@test.local',
            'password' => 'Strong#Pass1234',
            'role' => 'receptionist',
        ])->assertStatus(422);
        $this->assertArrayHasKey('plan', (array) $res->json('errors'));
    }

    public function test_portal_exposes_invoice_history_appointments_and_online_intake(): void
    {
        Queue::fake();

        $contact = Contact::create([
            'first_name' => 'سارا',
            'last_name' => 'پورتال',
            'phone_primary' => '09120001010',
        ]);
        $this->makeInvoice($contact, 120000);

        $otp = $this->postJson('/api/v1/portal/otp/request', ['phone' => '09120001010'])->assertOk();
        $code = (string) $otp->json('debug_otp');
        $verify = $this->postJson('/api/v1/portal/otp/verify', [
            'phone' => '09120001010',
            'code' => $code,
        ])->assertOk();
        $token = (string) $verify->json('token');

        $this->withToken($token)->getJson('/api/v1/portal/invoices')->assertOk()->assertJsonCount(1, 'data');
        $this->withToken($token)->getJson('/api/v1/portal/appointments')->assertOk();

        $this->withToken($token)->postJson('/api/v1/portal/intake', [
            'allergies' => 'پنی‌سیلین',
            'medications' => 'ندارد',
            'emergency_contact_name' => 'علی',
            'emergency_contact_phone' => '09120001011',
            'consent' => true,
        ])->assertCreated();

        $this->assertSame('پنی‌سیلین', $contact->fresh()->custom_fields['intake']['allergies'] ?? null);
        $this->assertDatabaseHas('patient_access_logs', [
            'contact_id' => $contact->id,
            'action' => 'portal_intake',
            'resource_type' => 'portal',
        ]);

        // Without a portal token, portal data endpoints are unauthorized
        $this->withToken('invalid-token')->getJson('/api/v1/portal/invoices')->assertUnauthorized();
    }

    public function test_plan_usage_endpoint_reports_limits_and_counts(): void
    {
        config(['voicereach.license.enforce' => false, 'voicereach.plan.max_users' => 10]);

        $owner = $this->makeUser('owner');
        $agent = $this->makeUser('call_agent');
        Contact::create(['first_name' => 'مشتری', 'last_name' => 'تست', 'phone_primary' => '09120007001']);

        $response = $this->actingAs($owner, 'sanctum')->getJson('/api/v1/plan/usage')->assertOk();
        $response->assertJsonPath('plan.max_users', 10)
            ->assertJsonPath('usage.users', 2)
            ->assertJsonPath('usage.contacts', 1)
            ->assertJsonPath('plan.remaining_users', 8)
            ->assertJsonStructure(['plan' => ['tier', 'license_enforced', 'max_users', 'features'], 'usage' => ['users', 'branches', 'contacts', 'contact_files', 'storage_bytes']]);

        $this->actingAs($agent, 'sanctum')->getJson('/api/v1/plan/usage')->assertForbidden();
    }
}
