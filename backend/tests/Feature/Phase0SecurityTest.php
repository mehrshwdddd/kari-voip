<?php

namespace Tests\Feature;

use App\Jobs\SendSmsJob;
use App\Models\AuditLog;
use App\Models\Branch;
use App\Models\User;
use App\Services\Auth\TotpService;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

final class Phase0SecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function makeUser(string $role, array $attributes = []): User
    {
        $user = User::factory()->create(['status' => 'active', ...$attributes]);
        $user->assignRole($role);

        return $user;
    }

    public function test_user_cannot_escalate_own_role_via_self_update(): void
    {
        $receptionist = $this->makeUser('receptionist');

        $this->actingAs($receptionist, 'sanctum')
            ->putJson("/api/v1/users/{$receptionist->id}", [
                'name' => 'Reception User',
                'email' => $receptionist->email,
                'role' => 'owner',
            ])
            ->assertOk();

        $fresh = $receptionist->fresh();
        $this->assertFalse($fresh->hasRole('owner'));
        $this->assertTrue($fresh->hasRole('receptionist'));
    }

    public function test_manager_cannot_edit_owner_and_cannot_create_users(): void
    {
        $owner = $this->makeUser('owner');
        $manager = $this->makeUser('branch_manager');

        $this->actingAs($manager, 'sanctum')
            ->putJson("/api/v1/users/{$owner->id}", [
                'name' => 'Changed',
                'email' => $owner->email,
            ])
            ->assertForbidden();

        $this->actingAs($manager, 'sanctum')
            ->postJson('/api/v1/users', [
                'name' => 'New User',
                'email' => 'new-user@test.local',
                'password' => 'secret1234',
                'role' => 'owner',
            ])
            ->assertForbidden();
    }

    public function test_otp_code_is_not_returned_in_response_message(): void
    {
        $this->makeUser('owner', ['phone' => '09123456789']);

        $response = $this->postJson('/api/v1/auth/login/otp/request', [
            'phone' => '09123456789',
        ])->assertOk();

        $otp = (string) Cache::get('otp_login_09123456789');
        $this->assertSame(5, strlen($otp));
        $this->assertStringNotContainsString($otp, (string) $response->json('message'));
    }

    public function test_two_factor_requires_real_totp_and_rejects_universal_code_and_raw_secret(): void
    {
        $totp = app(TotpService::class);
        $user = $this->makeUser('owner', [
            'email' => 'two-factor@test.local',
            'password' => bcrypt('secret123'),
        ]);
        $token = $user->createToken('enroll')->plainTextToken;

        // Enrollment must not auto-confirm 2FA
        $enroll = $this->withToken($token)
            ->postJson('/api/v1/auth/2fa/enable')
            ->assertOk()
            ->assertJsonPath('confirmed', false);

        $this->assertNull($user->fresh()->two_factor_confirmed_at);

        $secret = (string) $enroll->json('secret');

        // Wrong code cannot confirm
        $this->withToken($token)
            ->postJson('/api/v1/auth/2fa/confirm', ['code' => '123456'])
            ->assertStatus(422);

        // Real TOTP code confirms enrollment
        $this->withToken($token)
            ->postJson('/api/v1/auth/2fa/confirm', ['code' => $totp->code($secret)])
            ->assertOk();

        $this->assertNotNull($user->fresh()->two_factor_confirmed_at);

        // Login now returns requires_2fa
        $login = $this->postJson('/api/v1/auth/login', [
            'email' => 'two-factor@test.local',
            'password' => 'secret123',
        ])->assertOk()->assertJsonPath('requires_2fa', true);

        $tempToken = (string) $login->json('two_factor_token');

        // Universal code 123456 must be rejected
        $this->postJson('/api/v1/auth/2fa/verify', [
            'two_factor_token' => $tempToken,
            'code' => '123456',
        ])->assertStatus(422);

        // Raw secret must be rejected
        $this->postJson('/api/v1/auth/2fa/verify', [
            'two_factor_token' => $tempToken,
            'code' => $secret,
        ])->assertStatus(422);

        // Valid TOTP code logs in
        $this->postJson('/api/v1/auth/2fa/verify', [
            'two_factor_token' => $tempToken,
            'code' => $totp->code($secret),
        ])->assertOk()->assertJsonStructure(['token', 'user']);
    }

    public function test_send_sms_job_runs_through_sms_manager_and_logs_message(): void
    {
        SendSmsJob::dispatchSync('09121112233', 'متن تست پیامک', null, null, null, 'test');

        $this->assertDatabaseHas('message_logs', [
            'to_address' => '09121112233',
            'status' => 'sent',
        ]);
    }

    public function test_ai_api_key_is_masked_for_staff_and_redacted_in_audit_logs(): void
    {
        config(['voicereach.module_defaults.ai.api_key' => 'super-secret-key']);

        $receptionist = $this->makeUser('receptionist');
        $staffView = $this->actingAs($receptionist, 'sanctum')
            ->getJson('/api/v1/module-settings/ai')
            ->assertOk();

        $this->assertSame('********', $staffView->json('data.api_key'));

        $owner = $this->makeUser('owner');
        $ownerUpdate = $this->actingAs($owner, 'sanctum')
            ->putJson('/api/v1/module-settings/ai', [
                'settings' => ['api_key' => 'new-secret-key-value'],
            ])
            ->assertOk();

        $this->assertSame('new-secret-key-value', $ownerUpdate->json('data.api_key'));

        $log = AuditLog::where('event_type', 'like', '%module-settings%')->latest('id')->first();
        $this->assertNotNull($log);

        $encoded = json_encode($log->new_values);
        $this->assertStringNotContainsString('new-secret-key-value', (string) $encoded);
        $this->assertStringContainsString('[REDACTED]', (string) $encoded);
    }

    public function test_admin_endpoints_reject_receptionist(): void
    {
        $receptionist = $this->makeUser('receptionist');

        $this->actingAs($receptionist, 'sanctum')->getJson('/api/v1/ivr/flows')->assertForbidden();

        $this->actingAs($receptionist, 'sanctum')->postJson('/api/v1/custom-statuses', [
            'entity_type' => 'invoice',
            'name' => 'وضعیت تست',
        ])->assertForbidden();

        $this->actingAs($receptionist, 'sanctum')->postJson('/api/v1/treasury/bank-accounts', [
            'bank_name' => 'ملت',
            'owner_name' => 'شرکت',
        ])->assertForbidden();

        $this->actingAs($receptionist, 'sanctum')->postJson('/api/v1/notifications/broadcasts', [
            'title' => 'اطلاعیه',
            'body' => 'متن',
            'target_type' => 'all',
        ])->assertForbidden();
    }

    public function test_reports_are_branch_scoped_for_non_owner(): void
    {
        $branch = Branch::create(['name' => 'شعبه تست', 'code' => 'TST']);
        $owner = $this->makeUser('owner');
        $manager = $this->makeUser('branch_manager', ['branch_id' => $branch->id]);

        $response = $this->actingAs($manager, 'sanctum')
            ->getJson('/api/v1/reports/users')
            ->assertOk();

        $ids = collect($response->json('users_performance'))->pluck('id')->all();
        $this->assertContains($manager->id, $ids);
        $this->assertNotContains($owner->id, $ids);
    }

    public function test_voip_webhook_rejects_when_secret_is_not_configured(): void
    {
        config(['services.voip.webhook_secret' => null]);

        $this->withHeaders([
            'X-VoIP-Timestamp' => (string) time(),
            'X-VoIP-Signature' => 'some-signature',
        ])->postJson('/api/v1/calls/webhook', [
            'event' => 'call.started',
            'voip_call_id' => 'ast_no_secret_1',
        ])->assertStatus(503);
    }
}
