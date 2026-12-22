<?php

namespace Tests\Feature;

use App\Enums\CallDirectionEnum;
use App\Enums\CallStatusEnum;
use App\Enums\CallTypeEnum;
use App\Http\Middleware\EnsureValidLicenseMiddleware;
use App\Models\Call;
use App\Models\User;
use App\Services\Campaign\DNCChecker;
use App\Services\Licensing\LicenseVerifierService;
use App\Services\Telephony\RecordingCryptoService;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

class Commercial2026ReadinessTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);
    }

    public function test_security_headers_middleware_applies_owasp_headers(): void
    {
        $response = $this->getJson('/api/v1/setup/status');

        $response->assertStatus(200)
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

        $this->assertStringContainsString("default-src 'self'", (string) $response->headers->get('Content-Security-Policy'));
    }

    public function test_recording_crypto_service_encrypts_decrypts_and_detects_tampering(): void
    {
        $crypto = new RecordingCryptoService;
        $rawAudio = 'RIFF_TEST_WAV_AUDIO_BYTES_1234567890';

        $encrypted = $crypto->encrypt($rawAudio);
        $this->assertStringStartsWith('VRENC1', $encrypted);
        $this->assertNotEquals($rawAudio, $encrypted);
        $this->assertEquals($rawAudio, $crypto->decrypt($encrypted));

        // Legacy unencrypted file remains transparently readable
        $this->assertEquals($rawAudio, $crypto->decrypt($rawAudio));

        // Tampered ciphertext must throw
        $tampered = substr($encrypted, 0, -1).chr(ord($encrypted[-1]) ^ 0xFF);
        $this->expectException(RuntimeException::class);
        $crypto->decrypt($tampered);
    }

    public function test_ed25519_offline_license_verifier_validates_signature_expiry_and_domain(): void
    {
        $verifier = new LicenseVerifierService;
        $keys = LicenseVerifierService::generateKeyPair();

        $validToken = LicenseVerifierService::signPayload([
            'customer' => 'کلینیک تخصصی مهر',
            'domain' => 'clinic.voicereach.ir',
            'max_branches' => 5,
            'expires_at' => now()->addYear()->toDateString(),
        ], $keys['secret_key']);

        $ok = $verifier->verify($validToken, $keys['public_key'], 'clinic.voicereach.ir');
        $this->assertTrue($ok['valid']);
        $this->assertEquals(5, $ok['payload']['max_branches']);

        // Domain mismatch rejected
        $wrongDomain = $verifier->verify($validToken, $keys['public_key'], 'other.example.ir');
        $this->assertFalse($wrongDomain['valid']);

        // Expired license rejected
        $expiredToken = LicenseVerifierService::signPayload([
            'domain' => 'clinic.voicereach.ir',
            'expires_at' => now()->subDay()->toDateString(),
        ], $keys['secret_key']);
        $this->assertFalse($verifier->verify($expiredToken, $keys['public_key'], 'clinic.voicereach.ir')['valid']);
    }

    public function test_dnc_cache_invalidates_cleanly_on_opt_out_and_delete(): void
    {
        $checker = new DNCChecker;
        $phone = '09125556677';

        $this->assertFalse($checker->isBlocked($phone));

        $dnc = $checker->optOut($phone);
        $this->assertTrue($checker->isBlocked($phone));

        $dnc->delete();
        $this->assertFalse($checker->isBlocked($phone));
    }

    public function test_supervisor_can_monitor_active_call_with_chanspy_modes(): void
    {
        $owner = User::factory()->create(['status' => 'active']);
        $owner->assignRole('owner');

        $call = Call::create([
            'caller_number' => '09121112233',
            'callee_number' => '101',
            'direction' => CallDirectionEnum::INBOUND,
            'type' => CallTypeEnum::MANUAL,
            'status' => CallStatusEnum::ACTIVE,
            'voip_provider' => 'asterisk',
            'voip_call_id' => 'ast_live_999',
            'started_at' => now(),
            'answered_at' => now(),
        ]);

        config([
            'services.voip.host' => 'pbx.test',
            'services.voip.port' => 8088,
            'services.voip.ari_user' => 'asterisk',
            'services.voip.ari_secret' => 'test-secret',
        ]);
        Http::fake([
            'http://pbx.test:8088/ari/channels' => Http::response(['id' => 'ch_spy', 'name' => 'PJSIP/100'], 200),
        ]);

        $res = $this->actingAs($owner, 'sanctum')->postJson("/api/v1/calls/{$call->id}/monitor", [
            'mode' => 'whisper',
            'supervisor_extension' => '100',
        ]);

        $res->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('monitor.mode', 'whisper')
            ->assertJsonPath('monitor.chan_spy_options', 'qw');
    }

    public function test_license_cli_command_and_enforcement_middleware(): void
    {
        $this->artisan('voicereachos:license', ['--generate-keys' => true])
            ->expectsOutputToContain('VOICEREACH_LICENSE_PUBLIC_KEY=')
            ->assertSuccessful();

        $keys = LicenseVerifierService::generateKeyPair();
        $validToken = LicenseVerifierService::signPayload([
            'customer' => 'کلینیک پارس',
            'domain' => 'localhost',
            'max_branches' => 3,
            'expires_at' => now()->addYear()->toDateString(),
        ], $keys['secret_key']);

        config([
            'voicereach.license.enforce' => true,
            'voicereach.license.public_key' => $keys['public_key'],
            'voicereach.license.key' => 'invalid.token',
            'voicereach.license.domain' => 'localhost',
        ]);

        $middleware = app(EnsureValidLicenseMiddleware::class);
        $blockedResponse = $middleware->handle(request(), fn () => response()->json(['ok' => true]));
        $this->assertEquals(402, $blockedResponse->getStatusCode());

        config(['voicereach.license.key' => $validToken]);
        $allowedResponse = $middleware->handle(request(), fn () => response()->json(['ok' => true]));
        $this->assertEquals(200, $allowedResponse->getStatusCode());
    }
}
