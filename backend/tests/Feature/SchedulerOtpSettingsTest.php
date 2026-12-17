<?php

namespace Tests\Feature;

use App\Jobs\SendSmsJob;
use App\Models\User;
use App\Services\Scheduler\SchedulerSettingsService;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

final class SchedulerOtpSettingsTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);

        $this->owner = User::factory()->create(['status' => 'active']);
        $this->owner->assignRole('owner');
    }

    public function test_scheduler_tasks_are_configurable_and_interval_throttles_runs(): void
    {
        Cache::flush();
        $service = app(SchedulerSettingsService::class);

        $this->assertTrue($service->isEnabled('appointment_reminders'));
        $this->assertSame(1, $service->intervalMinutes('appointment_reminders'));

        $this->actingAs($this->owner, 'sanctum')
            ->putJson('/api/v1/module-settings/scheduler', [
                'settings' => [
                    'appointment_reminders_enabled' => false,
                    'scheduled_sms_enabled' => true,
                    'scheduled_sms_interval' => 5,
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.appointment_reminders_enabled', false)
            ->assertJsonPath('data.scheduled_sms_interval', 5);

        $service = app(SchedulerSettingsService::class);

        $this->assertFalse($service->isEnabled('appointment_reminders'));
        $this->assertFalse($service->shouldRun('appointment_reminders'));

        $this->assertTrue($service->shouldRun('scheduled_sms'));
        $this->assertFalse($service->shouldRun('scheduled_sms'));

        $this->actingAs($this->owner, 'sanctum')
            ->putJson('/api/v1/module-settings/scheduler', [
                'settings' => ['scheduled_sms_interval' => 1],
            ])
            ->assertOk();

        $service = app(SchedulerSettingsService::class);
        $this->assertTrue($service->shouldRun('scheduled_sms'));
        $this->assertTrue($service->shouldRun('scheduled_sms'));
    }

    public function test_otp_dev_settings_return_random_code_and_allow_login_in_local(): void
    {
        Queue::fake();

        $user = User::factory()->create([
            'phone' => '09120001122',
            'status' => 'active',
        ]);
        $user->assignRole('owner');

        $request = $this->postJson('/api/v1/auth/login/otp/request', [
            'phone' => '09120001122',
        ])->assertOk();

        $code = (string) $request->json('debug_otp');
        $this->assertSame(5, strlen($code));
        $this->assertSame($code, (string) Cache::get('otp_login_09120001122'));

        $this->postJson('/api/v1/auth/login/otp/verify', [
            'phone' => '09120001122',
            'code' => $code,
        ])->assertOk()->assertJsonStructure(['token', 'user']);

        Queue::assertNothingPushed();

        // Disable debug code -> no debug_otp and SMS job is dispatched instead
        $this->actingAs($this->owner, 'sanctum')
            ->putJson('/api/v1/module-settings/otp', [
                'settings' => ['dev_debug_enabled' => false],
            ])
            ->assertOk();

        $this->postJson('/api/v1/auth/login/otp/request', [
            'phone' => '09120001122',
        ])->assertOk()->assertJsonMissingPath('debug_otp');

        Queue::assertPushed(SendSmsJob::class);

        // Disable OTP login entirely -> request is rejected
        $this->actingAs($this->owner, 'sanctum')
            ->putJson('/api/v1/module-settings/otp', [
                'settings' => ['login_enabled' => false],
            ])
            ->assertOk();

        $this->postJson('/api/v1/auth/login/otp/request', [
            'phone' => '09120001122',
        ])->assertStatus(403);
    }

    public function test_otp_debug_code_is_never_exposed_outside_local_or_testing(): void
    {
        Queue::fake();

        User::factory()->create([
            'phone' => '09120003344',
            'status' => 'active',
        ])->assignRole('owner');

        $this->app['env'] = 'production';

        $this->postJson('/api/v1/auth/login/otp/request', [
            'phone' => '09120003344',
        ])->assertOk()->assertJsonMissingPath('debug_otp');

        Queue::assertPushed(SendSmsJob::class);
    }
}
