<?php

namespace Tests\Feature;

use App\Jobs\SendSmsJob;
use App\Models\AccountingLog;
use App\Models\Appointment;
use App\Models\Branch;
use App\Models\Call;
use App\Models\Campaign;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Service;
use App\Models\Staff;
use App\Models\User;
use App\Services\Campaign\DNCChecker;
use App\Services\Messaging\SmsComplianceGuard;
use Carbon\Carbon;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Tests\TestCase;

final class Phase0HardeningTest extends TestCase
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

    public function test_branch_manager_cannot_reach_other_branch_records_across_endpoints(): void
    {
        $branchA = Branch::create(['name' => 'شعبه الف', 'code' => 'H-A']);
        $branchB = Branch::create(['name' => 'شعبه ب', 'code' => 'H-B']);

        $managerA = $this->makeUser('branch_manager', ['branch_id' => $branchA->id]);
        $managerB = $this->makeUser('branch_manager', ['branch_id' => $branchB->id]);

        $contactA = Contact::create(['branch_id' => $branchA->id, 'first_name' => 'الف', 'last_name' => 'یک', 'phone_primary' => '09120000001']);
        $contactB = Contact::create(['branch_id' => $branchB->id, 'first_name' => 'ب', 'last_name' => 'دو', 'phone_primary' => '09120000002']);

        $invoiceB = Invoice::create([
            'branch_id' => $branchB->id,
            'invoice_number' => 'INV-HB-1',
            'contact_id' => $contactB->id,
            'status' => 'sent',
            'is_proforma' => false,
            'issue_date' => now()->toDateString(),
            'due_date' => now()->addDays(5)->toDateString(),
            'total_amount' => '500000.00',
            'paid_amount' => '0.00',
            'remaining_amount' => '500000.00',
        ]);

        $service = Service::create(['name' => 'خدمت', 'duration_minutes' => 30, 'price' => 100000, 'is_active' => true]);
        $staff = Staff::create(['user_id' => $managerB->id, 'name' => 'دکتر ب', 'is_active' => true]);

        $appointmentB = Appointment::create([
            'branch_id' => $branchB->id,
            'contact_id' => $contactB->id,
            'service_id' => $service->id,
            'staff_id' => $staff->id,
            'starts_at' => now()->addHour(),
            'ends_at' => now()->addHours(2),
            'status' => 'confirmed',
        ]);

        $callB = Call::create([
            'branch_id' => $branchB->id,
            'caller_number' => '09120000002',
            'callee_number' => '02188889999',
            'direction' => 'inbound',
            'type' => 'manual',
            'status' => 'ended',
        ]);

        $campaignB = Campaign::create(['branch_id' => $branchB->id, 'name' => 'کمپین ب', 'type' => 'audio', 'status' => 'draft']);

        // Direct object access must be forbidden
        $this->actingAs($managerA, 'sanctum')->getJson("/api/v1/contacts/{$contactB->id}")->assertForbidden();
        $this->actingAs($managerA, 'sanctum')->getJson("/api/v1/invoices/{$invoiceB->id}")->assertForbidden();
        $this->actingAs($managerA, 'sanctum')->getJson("/api/v1/appointments/{$appointmentB->id}")->assertForbidden();
        $this->actingAs($managerA, 'sanctum')->getJson("/api/v1/calls/{$callB->id}")->assertForbidden();
        $this->actingAs($managerA, 'sanctum')->getJson("/api/v1/campaigns/{$campaignB->id}")->assertForbidden();

        // Index endpoints must exclude the other branch
        $contacts = $this->actingAs($managerA, 'sanctum')->getJson('/api/v1/contacts?search=09120000002')->assertOk();
        $this->assertStringNotContainsString('09120000002', (string) json_encode($contacts->json('data')));

        $invoices = $this->actingAs($managerA, 'sanctum')->getJson('/api/v1/invoices')->assertOk();
        $invoiceIds = collect($invoices->json('data'))->pluck('id')->all();
        $this->assertNotContains($invoiceB->id, $invoiceIds);

        // Branch manager cannot send org-wide broadcast
        $this->actingAs($managerA, 'sanctum')->postJson('/api/v1/notifications/broadcasts', [
            'title' => 'اطلاعیه', 'body' => 'متن', 'target_type' => 'all',
        ])->assertForbidden();

        // Report scoping keeps manager inside their own branch (and non-branch fail closed)
        $reports = $this->actingAs($managerA, 'sanctum')->getJson('/api/v1/reports/appointments?branch_id='.$branchB->id)->assertOk();
        $this->assertStringNotContainsString('INV-HB-1', (string) json_encode($reports->json()));

        // Accounting trial balance ignores branch_id input for scoped users
        $tb = $this->actingAs($managerA, 'sanctum')->getJson('/api/v1/accounting/trial-balance?branch_id='.$branchB->id)->assertOk();
        $this->assertNotSame($branchB->id, $tb->json('branch_id'));

        // Null-branch user sees no branch-scoped data (fail closed)
        $noBranch = $this->makeUser('branch_manager');
        $this->actingAs($noBranch, 'sanctum')->getJson("/api/v1/contacts/{$contactB->id}")->assertForbidden();
        $this->actingAs($noBranch, 'sanctum')->getJson("/api/v1/invoices/{$invoiceB->id}")->assertForbidden();
        $this->actingAs($noBranch, 'sanctum')->getJson("/api/v1/calls/{$callB->id}")->assertForbidden();
    }

    public function test_wallet_topup_creates_real_payment_ledger_and_is_idempotent(): void
    {
        $owner = $this->makeUser('owner');
        $receptionist = $this->makeUser('receptionist');
        $branch = Branch::create(['name' => 'شعبه مالی', 'code' => 'FIN']);
        $accountant = $this->makeUser('accountant', ['branch_id' => $branch->id]);

        $contact = Contact::create([
            'branch_id' => $branch->id,
            'first_name' => 'مشتری',
            'last_name' => 'کیف',
            'phone_primary' => '09121112233',
            'credit_balance' => '0.00',
        ]);

        $res = $this->actingAs($accountant, 'sanctum')
            ->postJson("/api/v1/contacts/{$contact->id}/wallet/topup", [
                'amount' => 150000,
                'method' => 'cash',
                'gateway_ref' => 'TOPUP-HARDENING-1',
            ])
            ->assertOk();

        $payment = Payment::where('gateway_ref', 'TOPUP-HARDENING-1')->firstOrFail();
        $this->assertNull($payment->invoice_id);
        $this->assertSame('completed', $payment->status);
        $this->assertSame('150000.00', (string) $contact->fresh()->credit_balance);
        $this->assertSame($payment->id, (int) $res->json('payment.id'));

        $this->assertDatabaseHas('accounting_logs', [
            'reference_type' => 'wallet_topup',
            'reference_id' => $payment->id,
            'contact_id' => $contact->id,
        ]);
        $this->assertGreaterThanOrEqual(1, AccountingLog::where('reference_type', 'wallet_topup')->count());

        // Double-entry ledger must stay balanced
        $debit = (float) DB::table('journal_lines')->sum('debit');
        $credit = (float) DB::table('journal_lines')->sum('credit');
        $this->assertGreaterThan(0, $debit);
        $this->assertEqualsWithDelta($debit, $credit, 0.001);

        // Duplicate gateway reference must be rejected
        $this->actingAs($accountant, 'sanctum')
            ->postJson("/api/v1/contacts/{$contact->id}/wallet/topup", [
                'amount' => 150000, 'method' => 'cash', 'gateway_ref' => 'TOPUP-HARDENING-1',
            ])
            ->assertStatus(422);

        // Receptionist has no treasury permission
        $this->actingAs($receptionist, 'sanctum')
            ->postJson("/api/v1/contacts/{$contact->id}/wallet/topup", ['amount' => 10000])
            ->assertForbidden();

        // Accountant of another branch cannot topup this contact
        $otherBranch = Branch::create(['name' => 'شعبه دیگر', 'code' => 'OTH']);
        $otherAccountant = $this->makeUser('accountant', ['branch_id' => $otherBranch->id]);
        $this->actingAs($otherAccountant, 'sanctum')
            ->postJson("/api/v1/contacts/{$contact->id}/wallet/topup", ['amount' => 10000])
            ->assertForbidden();
    }

    public function test_invoice_printable_html_escapes_xss_and_sets_security_headers(): void
    {
        $owner = $this->makeUser('owner');
        $xssName = '<script>alert("xss")</script>';
        $contact = Contact::create(['first_name' => $xssName, 'phone_primary' => '09123334455']);

        $invoice = Invoice::create([
            'invoice_number' => 'INV-XSS-1',
            'contact_id' => $contact->id,
            'status' => 'draft',
            'is_proforma' => false,
            'issue_date' => now()->toDateString(),
            'due_date' => now()->addDays(5)->toDateString(),
            'total_amount' => '100000.00',
            'remaining_amount' => '100000.00',
            'notes' => '<img src=x onerror=alert(1)>',
        ]);

        $res = $this->actingAs($owner, 'sanctum')->get("/api/v1/invoices/{$invoice->id}/pdf")->assertOk();
        $res->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->assertStringContainsString("default-src 'none'", (string) $res->headers->get('Content-Security-Policy'));
        $html = $res->getContent();
        $this->assertStringNotContainsString('<script>alert("xss")</script>', $html);
        $this->assertStringNotContainsString('<img src=x onerror=alert(1)>', $html);
        $this->assertStringContainsString('&lt;script&gt;', $html);
    }

    public function test_session_tokens_expire_and_logout_all_and_password_change_revoke_tokens(): void
    {
        $owner = $this->makeUser('owner', [
            'email' => 'sessions@test.local',
            'password' => 'OldStrong#Pass123',
        ]);

        $login = fn (string $password) => $this->postJson('/api/v1/auth/login', [
            'email' => 'sessions@test.local',
            'password' => $password,
        ]);

        $tokenA = (string) $login('OldStrong#Pass123')->assertOk()->json('token');
        $tokenB = (string) $login('OldStrong#Pass123')->assertOk()->json('token');

        $this->assertNotSame($tokenA, $tokenB);
        $this->assertSame(0, DB::table('personal_access_tokens')->whereNull('expires_at')->count());
        $this->assertSame(2, DB::table('user_sessions')->where('user_id', $owner->id)->whereNull('revoked_at')->count());

        // Logout-all invalidates every token, including the current one
        $this->withToken($tokenA)->postJson('/api/v1/auth/logout-all')->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withToken($tokenA)->getJson('/api/v1/auth/me')->assertUnauthorized();
        $this->app['auth']->forgetGuards();
        $this->withToken($tokenB)->getJson('/api/v1/auth/me')->assertUnauthorized();
        $this->app['auth']->forgetGuards();

        // Password change revokes other sessions but keeps the current one
        $tokenC = (string) $login('OldStrong#Pass123')->assertOk()->json('token');
        $this->app['auth']->forgetGuards();
        $tokenD = (string) $login('OldStrong#Pass123')->assertOk()->json('token');
        $this->app['auth']->forgetGuards();

        $this->withToken($tokenC)->putJson('/api/v1/auth/profile', [
            'name' => $owner->name,
            'email' => $owner->email,
            'password' => 'NewStrong#Pass123',
        ])->assertOk();
        $this->app['auth']->forgetGuards();

        $this->withToken($tokenC)->getJson('/api/v1/auth/me')->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withToken($tokenD)->getJson('/api/v1/auth/me')->assertUnauthorized();
        $this->app['auth']->forgetGuards();
        Cache::flush();
        $login('OldStrong#Pass123')->assertStatus(422);
        Cache::flush();
        $login('NewStrong#Pass123')->assertOk()->assertJsonStructure(['token']);
    }

    public function test_sms_guard_blocks_dnc_consent_and_quiet_hours_for_automated_messages(): void
    {
        $owner = $this->makeUser('owner');
        $guard = app(SmsComplianceGuard::class);

        // Quiet hours logic (Tehran time)
        $this->assertTrue($guard->isWithinAllowedHours(Carbon::parse('2026-12-22 12:00', 'Asia/Tehran')));
        $this->assertFalse($guard->isWithinAllowedHours(Carbon::parse('2026-12-22 23:30', 'Asia/Tehran')));

        $contact = Contact::create([
            'first_name' => 'بدون',
            'last_name' => 'رضایت',
            'phone_primary' => '09125556677',
            'sms_consent' => false,
        ]);

        // Automated SMS to a contact without consent must be blocked
        try {
            SendSmsJob::dispatchSync('09125556677', 'پیام خودکار', $contact->id, null, null, 'reminder');
        } catch (RuntimeException) {
            // Expected: job throws when the message is not sent
        }
        $this->assertDatabaseHas('message_logs', [
            'to_address' => '09125556677',
            'status' => 'blocked',
        ]);

        // Even with consent, DNC blocks every SMS (manual or automated)
        $contact->update(['sms_consent' => true]);
        app(DNCChecker::class)->optOut('09125556677', 'test', 'درخواست مشتری', $owner->id);
        DNCChecker::forgetCache('09125556677');

        $this->assertTrue($guard->isDncBlocked('09125556677'));

        try {
            SendSmsJob::dispatchSync('09125556677', 'پیام یادآور', $contact->id, null, null, 'test');
        } catch (RuntimeException) {
            // Expected
        }
        $this->assertSame(0, DB::table('message_logs')->where('to_address', '09125556677')->where('status', 'sent')->count());

        // Pattern SMS endpoint respects the guard and does not report success
        $pattern = $this->actingAs($owner, 'sanctum')->postJson('/api/v1/messages/send-pattern', [
            'to_address' => '09125556677',
            'pattern_code' => 'TEST-PATTERN',
            'params' => ['name' => 'تست'],
        ])->assertCreated();
        $this->assertSame('blocked', $pattern->json('data.status'));
    }

    public function test_recording_is_encrypted_at_rest_and_streamed_decrypted(): void
    {
        Storage::fake('local');
        $owner = $this->makeUser('owner');
        $call = Call::create([
            'caller_number' => '09121112233',
            'callee_number' => '02188889999',
            'direction' => 'inbound',
            'type' => 'manual',
            'status' => 'ended',
            'voip_call_id' => 'sim_enc_1',
        ]);

        $this->actingAs($owner, 'sanctum')->postJson("/api/v1/calls/{$call->id}/recording/start")->assertOk();
        $call->refresh();
        $this->assertNotNull($call->recording_path);

        $rawStored = (string) Storage::disk('local')->get($call->recording_path);
        $this->assertStringStartsWith('VRENC1', $rawStored);

        $this->actingAs($owner, 'sanctum')->postJson("/api/v1/calls/{$call->id}/recording/stop")->assertOk();
        $this->assertStringStartsWith('VRENC1', (string) Storage::disk('local')->get($call->recording_path));

        $signedUrl = $this->actingAs($owner, 'sanctum')
            ->getJson("/api/v1/calls/{$call->id}/recording")
            ->assertOk()
            ->json('recording_url');

        $streamed = $this->get($signedUrl)->assertOk();
        $this->assertStringStartsWith('RIFF', $streamed->streamedContent());
        $this->assertNotSame($rawStored, $streamed->streamedContent());
    }

    public function test_real_pbx_failure_returns_502_instead_of_fake_success(): void
    {
        config([
            'services.voip.host' => 'pbx.test',
            'services.voip.port' => 8088,
            'services.voip.ari_user' => 'asterisk',
            'services.voip.ari_secret' => 'secret',
        ]);
        Http::fake([
            'http://pbx.test:8088/ari/channels*' => Http::response(['message' => 'PBX down'], 500),
        ]);

        $owner = $this->makeUser('owner');
        $res = $this->actingAs($owner, 'sanctum')->postJson('/api/v1/calls/click-to-call', [
            'callee_number' => '09121112233',
            'caller_extension' => '100',
        ]);

        $this->assertContains($res->status(), [422, 502]);
        $this->assertSame(0, Call::count());
    }
}
