<?php

namespace Tests\Feature;

use App\Enums\RoleEnum;
use App\Models\AccountingLog;
use App\Models\Branch;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\User;
use App\Services\Licensing\LicenseVerifierService;
use App\Services\ModuleSettingsManager;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use RuntimeException;
use Tests\TestCase;

final class EnterpriseV2BackendTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private User $receptionist;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);

        $this->owner = User::factory()->create(['email' => 'owner-v2@test.local']);
        $this->owner->assignRole(RoleEnum::OWNER->value);

        $this->receptionist = User::factory()->create(['email' => 'reception-v2@test.local']);
        $this->receptionist->assignRole(RoleEnum::RECEPTIONIST->value);
    }

    public function test_module_settings_engine_and_dynamic_billing_vat(): void
    {
        $branch = Branch::create([
            'name' => 'شعبه ونک',
            'code' => 'VN-01',
            'is_active' => true,
        ]);

        $this->actingAs($this->owner, 'sanctum')
            ->putJson('/api/v1/module-settings/billing', [
                'branch_id' => $branch->id,
                'settings' => [
                    'vat_rate' => 10.0,
                    'invoice_prefix' => 'VN-',
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.vat_rate', 10)
            ->assertJsonPath('data.invoice_prefix', 'VN-');

        $manager = app(ModuleSettingsManager::class);
        $this->assertEquals(10.0, $manager->value('billing', 'vat_rate', 9.0, $branch->id));
        $this->assertEquals(9.0, $manager->value('billing', 'vat_rate', 9.0, null));
    }

    public function test_accounting_log_is_immutable(): void
    {
        $contact = Contact::create([
            'first_name' => 'مریم',
            'last_name' => 'احمدی',
            'phone_primary' => '09121112233',
        ]);

        $log = AccountingLog::create([
            'reference_type' => 'invoice',
            'reference_id' => 1,
            'contact_id' => $contact->id,
            'debit' => 500000,
            'credit' => 0,
            'balance_after' => 500000,
            'description' => 'سند تست',
            'created_at' => now(),
        ]);

        $this->expectException(RuntimeException::class);
        $log->update(['debit' => 100]);
    }

    public function test_gates_block_unauthorized_roles_from_admin_modules(): void
    {
        $this->actingAs($this->receptionist, 'sanctum')
            ->getJson('/api/v1/developer/webhooks')
            ->assertForbidden();

        $this->actingAs($this->receptionist, 'sanctum')
            ->getJson('/api/v1/voip/config')
            ->assertForbidden();

        $this->actingAs($this->receptionist, 'sanctum')
            ->getJson('/api/v1/roles')
            ->assertForbidden();
    }

    public function test_user_profile_presence_and_sessions_endpoints(): void
    {
        $token = $this->owner->createToken('playwright-device')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/profile')
            ->assertOk()
            ->assertJsonPath('data.email', 'owner-v2@test.local');

        $this->withToken($token)
            ->putJson('/api/v1/profile/presence', ['presence_status' => 'busy'])
            ->assertOk()
            ->assertJsonPath('presence_status', 'busy');

        $this->withToken($token)
            ->getJson('/api/v1/profile/sessions')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_customer_portal_otp_login_and_isolation(): void
    {
        Queue::fake();

        Contact::create([
            'first_name' => 'علی',
            'last_name' => 'رضایی',
            'phone_primary' => '09123334455',
        ]);

        // Send Persian digits to verify NormalizePersianInput middleware works
        $otpRes = $this->postJson('/api/v1/portal/otp/request', [
            'phone' => '۰۹۱۲۳۳۳۴۴۵۵',
        ])->assertOk();

        $code = (string) $otpRes->json('debug_otp');
        $this->assertSame(6, strlen($code));

        $verifyRes = $this->postJson('/api/v1/portal/otp/verify', [
            'phone' => '09123334455',
            'code' => $code,
        ])->assertOk();

        $portalToken = (string) $verifyRes->json('token');

        $this->withToken($portalToken)
            ->getJson('/api/v1/portal/overview')
            ->assertOk()
            ->assertJsonPath('contact.phone_primary', '09123334455');

        // Portal token MUST NOT access staff Sanctum endpoints
        $this->withToken($portalToken)
            ->getJson('/api/v1/contacts')
            ->assertUnauthorized();
    }

    public function test_idempotency_key_prevents_duplicate_invoices(): void
    {
        $contact = Contact::create([
            'first_name' => 'سارا',
            'last_name' => 'کریمی',
            'phone_primary' => '09125556677',
        ]);

        $payload = [
            'contact_id' => $contact->id,
            'items' => [
                ['name' => 'مشاوره تخصصی', 'quantity' => 1, 'unit_price' => 1000000],
            ],
        ];

        $key = 'inv-idem-test-001';

        $first = $this->actingAs($this->owner, 'sanctum')
            ->withHeader('Idempotency-Key', $key)
            ->postJson('/api/v1/invoices', $payload)
            ->assertCreated();

        $second = $this->actingAs($this->owner, 'sanctum')
            ->withHeader('Idempotency-Key', $key)
            ->postJson('/api/v1/invoices', $payload)
            ->assertCreated()
            ->assertHeader('X-Idempotency-Replayed', 'true');

        $this->assertSame($first->json('data.id'), $second->json('data.id'));
        $this->assertSame(1, Invoice::count());
    }

    public function test_tiered_license_feature_and_agent_limits(): void
    {
        $verifier = new LicenseVerifierService;
        $keys = LicenseVerifierService::generateKeyPair();

        $token = LicenseVerifierService::signPayload([
            'customer' => 'کلینیک نمونه',
            'tier' => 'pro',
            'max_agents' => 25,
            'expires_at' => now()->addYear()->toIso8601String(),
        ], $keys['secret_key']);

        $result = $verifier->verify($token, $keys['public_key']);

        $this->assertTrue($result['valid']);
        $this->assertTrue($verifier->hasFeature($result['payload'], 'ai_receptionist'));
        $this->assertFalse($verifier->hasFeature($result['payload'], 'whitelabel'));
        $this->assertSame(25, $verifier->maxAgents($result['payload']));
    }
}
