<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\InitialSystemSeeder;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminSeedPasswordTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['voicereach.seed.admin_password' => '']);
        $this->seed(RoleAndPermissionSeeder::class);
    }

    public function test_seeder_uses_configured_admin_password_for_new_owner(): void
    {
        config(['voicereach.seed.admin_password' => 'Configured#Pass123']);

        $this->seed(InitialSystemSeeder::class);

        $owner = User::where('email', 'admin@voicereach.local')->firstOrFail();
        $this->assertTrue(Hash::check('Configured#Pass123', $owner->password));
    }

    public function test_seeder_updates_existing_owner_to_configured_admin_password(): void
    {
        $this->seed(InitialSystemSeeder::class);

        config(['voicereach.seed.admin_password' => 'Configured#Pass123']);
        $this->seed(InitialSystemSeeder::class);

        $owner = User::where('email', 'admin@voicereach.local')->firstOrFail();
        $this->assertTrue(Hash::check('Configured#Pass123', $owner->password));
    }

    public function test_seeder_generates_random_password_when_env_is_empty(): void
    {
        $this->seed(InitialSystemSeeder::class);

        $owner = User::where('email', 'admin@voicereach.local')->firstOrFail();
        $this->assertTrue(Hash::check('Configured#Pass123', $owner->password) === false);
        $this->assertNotEmpty($owner->password);
    }
}
