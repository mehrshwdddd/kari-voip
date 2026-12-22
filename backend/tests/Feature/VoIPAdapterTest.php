<?php

namespace Tests\Feature;

use App\Models\Integration;
use App\Models\User;
use App\Services\Telephony\Adapters\AsteriskAdapter;
use App\Services\Telephony\Adapters\GenericSipAdapter;
use App\Services\Telephony\Adapters\IssabelAdapter;
use App\Services\Telephony\TelephonyManager;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class VoIPAdapterTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);
    }

    private function configureVoip(string $adapter = 'asterisk'): void
    {
        Integration::create([
            'name' => 'PBX Test',
            'type' => 'voip',
            'adapter_class' => $adapter,
            'credentials' => ['ari_user' => 'asterisk', 'ari_secret' => 'secret'],
            'config' => ['host' => 'pbx.test', 'port' => 8088, 'context' => 'from-internal'],
            'status' => 'active',
        ]);
    }

    public function test_telephony_manager_resolves_adapters_and_executes_real_ari_commands(): void
    {
        $this->configureVoip();

        Http::fake([
            'http://pbx.test:8088/ari/channels' => Http::response(['id' => 'ch_123', 'name' => 'PJSIP/09121112233'], 200),
            'http://pbx.test:8088/ari/channels/ch_123/answer' => Http::response([], 204),
            'http://pbx.test:8088/ari/channels/ch_123/hold' => Http::response([], 204),
            'http://pbx.test:8088/ari/channels/ch_123/mute*' => Http::response([], 204),
            'http://pbx.test:8088/ari/channels/ch_123/redirect' => Http::response([], 204),
            'http://pbx.test:8088/ari/channels/ch_123*' => Http::response([], 204),
            'http://pbx.test:8088/ari/asterisk/info' => Http::response(['system' => ['version' => '20.5.0']], 200),
            'http://issabel.test:8088/ari/asterisk/info' => Http::response(['system' => ['version' => '16.8.0']], 200),
        ]);

        $manager = app(TelephonyManager::class);

        $asterisk = $manager->adapter('asterisk');
        $this->assertInstanceOf(AsteriskAdapter::class, $asterisk);

        $originate = $asterisk->originateCall('101', '09121112233');
        $this->assertSame('ch_123', $originate['voip_call_id']);
        $this->assertSame('ringing', $originate['status']);
        $this->assertTrue($asterisk->answerCall($originate['voip_call_id']));
        $this->assertTrue($asterisk->holdCall($originate['voip_call_id'], true));
        $this->assertTrue($asterisk->muteCall($originate['voip_call_id'], true));
        $this->assertTrue($asterisk->transferCall($originate['voip_call_id'], '105'));
        $this->assertTrue($asterisk->hangupCall($originate['voip_call_id']));

        $connection = $asterisk->testConnection(['host' => 'pbx.test', 'port' => 8088, 'ari_user' => 'asterisk', 'ari_secret' => 'secret']);
        $this->assertTrue($connection['connected']);
        $this->assertSame('20.5.0', $connection['version']);

        $issabel = $manager->adapter('issabel');
        $this->assertInstanceOf(IssabelAdapter::class, $issabel);
        $this->assertTrue($issabel->testConnection(['host' => 'issabel.test', 'ari_user' => 'asterisk', 'ari_secret' => 'secret'])['connected']);

        $sip = $manager->adapter('sip_webrtc');
        $this->assertInstanceOf(GenericSipAdapter::class, $sip);
        Http::fake(['http://sip.ir:5060/health' => Http::response(['version' => 'WebRTC GW 1.0'], 200)]);
        $this->assertTrue($sip->testConnection(['host' => 'sip.ir'])['connected']);
    }

    public function test_voip_connection_test_fails_honestly_when_pbx_is_unreachable(): void
    {
        Http::fake([
            '*' => Http::failedConnection(),
        ]);

        $adapter = new AsteriskAdapter(['host' => 'unreachable.test', 'port' => 8088, 'ari_user' => 'asterisk', 'ari_secret' => 'secret']);
        $result = $adapter->testConnection();

        $this->assertFalse($result['connected']);
        $this->assertSame('Unknown', $result['version']);

        $this->expectException(\RuntimeException::class);
        $adapter->originateCall('101', '09121112233');
    }

    public function test_voip_config_wizard_can_save_and_test_connection(): void
    {
        Http::fake([
            'http://10.0.0.15:8088/ari/asterisk/info' => Http::response(['system' => ['version' => '18.20.0']], 200),
        ]);

        $owner = User::factory()->create(['status' => 'active']);
        $owner->assignRole('owner');

        $saveResponse = $this->actingAs($owner, 'sanctum')->putJson('/api/v1/voip/config', [
            'name' => 'مرکز تلفن ایزابل',
            'adapter_class' => 'issabel',
            'host' => '10.0.0.15',
            'port' => 8088,
            'username' => 'admin',
            'secret' => 'supersecret',
            'context' => 'from-internal',
            'reception_mode' => 'hybrid',
        ]);

        $saveResponse->assertOk()
            ->assertJsonPath('integration.adapter_class', 'issabel')
            ->assertJsonPath('integration.config.host', '10.0.0.15');

        $testResponse = $this->actingAs($owner, 'sanctum')->postJson('/api/v1/voip/test-connection', [
            'adapter_class' => 'issabel',
            'host' => '10.0.0.15',
            'port' => 8088,
        ]);

        $testResponse->assertOk()
            ->assertJsonPath('connected', true);
    }
}
