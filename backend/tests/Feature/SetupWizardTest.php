<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SetupWizardTest extends TestCase
{
    use RefreshDatabase;

    private const INSTALL_TOKEN = 'test-install-token-0123456789abcdef';

    protected function setUp(): void
    {
        parent::setUp();
        config(['voicereach.setup.install_token' => self::INSTALL_TOKEN]);
    }

    private function validPayload(array $overrides = []): array
    {
        return array_merge([
            'install_token' => self::INSTALL_TOKEN,
            'company_name' => 'کلینیک تخصصی دکتر تهرانی',
            'company_phone' => '02188889999',
            'company_address' => 'تهران، خیابان ولیعصر',
            'admin_name' => 'دکتر امید تهرانی',
            'admin_email' => 'dr.tehrani@example.com',
            'admin_phone' => '09121112233',
            'admin_password' => 'SecurePass123!',
            'branch_name' => 'شعبه مرکزی ولیعصر',
            'branch_code' => 'VALIASR',
            'voip_adapter' => 'asterisk',
            'voip_host' => '192.168.1.100',
            'voip_port' => 5038,
        ], $overrides);
    }

    public function test_setup_status_and_installation_wizard_flow(): void
    {
        // 1. Initial status before installation
        $statusRes = $this->getJson('/api/v1/setup/status');
        $statusRes->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.is_installed', false)
            ->assertJsonPath('data.has_company', false)
            ->assertJsonPath('data.has_user', false)
            ->assertJsonMissingPath('data.php_version');

        // 2. Perform installation via wizard with a valid install token
        $installRes = $this->postJson('/api/v1/setup/install', $this->validPayload());

        $installRes->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonMissingPath('data.token')
            ->assertJsonStructure([
                'status',
                'message',
                'data' => [
                    'user',
                    'company',
                    'branch',
                ],
            ]);

        $this->assertDatabaseHas('company_profile', [
            'name' => 'کلینیک تخصصی دکتر تهرانی',
        ]);

        $this->assertDatabaseHas('users', [
            'email' => 'dr.tehrani@example.com',
        ]);

        $adminUser = User::where('email', 'dr.tehrani@example.com')->first();
        $this->assertTrue($adminUser->hasRole('owner'));

        // 3. Status after installation
        $statusAfter = $this->getJson('/api/v1/setup/status');
        $statusAfter->assertStatus(200)
            ->assertJsonPath('data.is_installed', true);

        // 4. Repeated installation must be rejected with 410 Gone
        $repeatedRes = $this->postJson('/api/v1/setup/install', $this->validPayload([
            'company_name' => 'سازمان دوم',
            'admin_email' => 'admin2@example.com',
        ]));

        $repeatedRes->assertStatus(410)
            ->assertJsonPath('status', 'error');
    }

    public function test_installation_requires_valid_install_token(): void
    {
        // Missing token
        $payload = $this->validPayload();
        unset($payload['install_token']);
        $this->postJson('/api/v1/setup/install', $payload)
            ->assertStatus(422)
            ->assertJsonValidationErrors(['install_token']);

        // Wrong token
        $this->postJson('/api/v1/setup/install', $this->validPayload([
            'install_token' => 'wrong-token',
        ]))->assertStatus(403);

        $this->assertDatabaseCount('users', 0);
        $this->assertDatabaseCount('company_profile', 0);
    }

    public function test_installation_refuses_when_no_server_token_is_configured(): void
    {
        config(['voicereach.setup.install_token' => '']);

        $this->postJson('/api/v1/setup/install', $this->validPayload([
            'install_token' => 'anything',
        ]))->assertStatus(403);

        $this->assertDatabaseCount('users', 0);
    }

    public function test_installation_rejects_weak_passwords(): void
    {
        $this->postJson('/api/v1/setup/install', $this->validPayload([
            'admin_password' => 'password123',
        ]))->assertStatus(422)
            ->assertJsonValidationErrors(['admin_password']);

        $this->postJson('/api/v1/setup/install', $this->validPayload([
            'admin_password' => 'Short1!',
        ]))->assertStatus(422)
            ->assertJsonValidationErrors(['admin_password']);
    }
}
