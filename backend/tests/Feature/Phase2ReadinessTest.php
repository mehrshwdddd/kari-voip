<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;
use ZipArchive;

final class Phase2ReadinessTest extends TestCase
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

    public function test_private_channel_authorization_metrics_and_structured_request_log(): void
    {
        config()->set('broadcasting.default', 'reverb');
        config()->set('broadcasting.connections.reverb.key', 'test-key');
        config()->set('broadcasting.connections.reverb.secret', 'test-secret');
        config()->set('broadcasting.connections.reverb.app_id', 'test-app');
        // Re-register channel callbacks on the newly selected broadcaster driver.
        require base_path('routes/channels.php');

        $auth = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/broadcasting/auth', [
                'socket_id' => '1234.5678',
                'channel_name' => 'private-branch.central',
            ])
            ->assertOk();

        $this->assertNotEmpty($auth->json('auth'));

        $branch = Branch::create([
            'name' => 'شعبه دوم',
            'code' => 'BR-02',
            'is_active' => true,
        ]);

        $receptionist = User::factory()->create([
            'status' => 'active',
            'branch_id' => $branch->id,
        ]);
        $receptionist->assignRole('receptionist');

        // A receptionist cannot subscribe to another branch's private channel.
        $this->actingAs($receptionist, 'sanctum')
            ->postJson('/api/v1/broadcasting/auth', [
                'socket_id' => '1234.5678',
                'channel_name' => 'private-branch.999',
            ])
            ->assertForbidden();

        $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/developer/metrics')
            ->assertOk()
            ->assertJsonStructure([
                'generated_at',
                'queue' => ['connection', 'pending', 'failed_total', 'failed_last_24h'],
                'realtime' => ['broadcaster', 'reverb_configured'],
                'operations' => [
                    'appointments_today',
                    'invoices_today',
                    'payments_today_count',
                    'payments_today_total',
                    'active_campaigns',
                    'sms_failed_last_24h',
                ],
                'backup' => ['latest'],
            ]);

        $this->actingAs($receptionist, 'sanctum')
            ->getJson('/api/v1/developer/metrics')
            ->assertForbidden();

        $structuredLog = storage_path('logs/structured.log');
        $this->assertTrue(File::exists($structuredLog));
        $this->assertStringContainsString('http_request', (string) File::get($structuredLog));
    }

    public function test_backup_and_restore_roundtrip_for_sqlite_database(): void
    {
        if (! class_exists(ZipArchive::class)) {
            $this->markTestSkipped('PHP zip extension is not available.');
        }

        $tempDir = sys_get_temp_dir().DIRECTORY_SEPARATOR.'vr_backup_test_'.uniqid();
        File::makeDirectory($tempDir, 0755, true, true);
        $dbFile = $tempDir.DIRECTORY_SEPARATOR.'database.sqlite';
        File::put($dbFile, 'SQLITE-TEST-CONTENT-'.uniqid());

        $backupDir = storage_path('app/backups');
        $before = File::isDirectory($backupDir) ? File::glob($backupDir.'/voicereachos_backup_*.zip') : [];

        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', $dbFile);

        try {
            $this->artisan('voicereachos:backup')->assertExitCode(0);

            $after = File::glob($backupDir.'/voicereachos_backup_*.zip');
            $newFiles = array_values(array_diff($after, $before));
            $this->assertNotEmpty($newFiles, 'Backup archive was not created.');
            $zipPath = $newFiles[0];

            $zip = new ZipArchive;
            $this->assertTrue($zip->open($zipPath) === true);
            $this->assertNotFalse($zip->getFromName('database/database.sqlite'));
            $this->assertNotFalse($zip->getFromName('backup_metadata.json'));
            $zip->close();

            $original = File::get($dbFile);
            File::delete($dbFile);
            $this->assertFalse(File::exists($dbFile));

            $this->artisan('voicereachos:restore', [
                'file' => $zipPath,
                '--force' => true,
            ])->assertExitCode(0);

            $this->assertTrue(File::exists($dbFile));
            $this->assertSame($original, File::get($dbFile));
        } finally {
            if (isset($zipPath) && File::exists($zipPath)) {
                File::delete($zipPath);
            }
            File::deleteDirectory($tempDir);
        }
    }
}
