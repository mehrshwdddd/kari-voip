<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Branch;
use App\Models\Contact;
use App\Models\Conversation;
use App\Models\Invoice;
use App\Models\MessageLog;
use App\Models\NpsResponse;
use App\Models\Service;
use App\Models\Staff;
use App\Models\User;
use App\Services\Campaign\DNCChecker;
use Carbon\Carbon;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

final class Phase3GrowthAndInboxTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private Service $service;

    private Staff $staff;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);
        Http::fake(['*' => Http::response(['status' => 200, 'entries' => []], 200)]);
        Carbon::setTestNow(Carbon::parse('2026-12-17 10:00:00', 'Asia/Tehran'));

        $this->owner = User::factory()->create(['status' => 'active']);
        $this->owner->assignRole('owner');
        $this->service = Service::create([
            'name' => 'مشاوره',
            'duration_minutes' => 30,
            'price' => 500000,
            'is_active' => true,
        ]);
        $this->staff = Staff::create(['name' => 'دکتر نادری', 'title' => 'متخصص', 'is_active' => true]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function makeContact(string $phone = '09121112233', array $extra = []): Contact
    {
        return Contact::create(array_merge([
            'first_name' => 'سارا',
            'last_name' => 'احمدی',
            'phone_primary' => $phone,
            'sms_consent' => true,
        ], $extra));
    }

    private function makeCompletedAppointment(Contact $contact, Carbon $startsAt, Carbon $endsAt): Appointment
    {
        return Appointment::create([
            'contact_id' => $contact->id,
            'service_id' => $this->service->id,
            'staff_id' => $this->staff->id,
            'status' => 'completed',
            'starts_at' => $startsAt,
            'ends_at' => $endsAt,
        ]);
    }

    private function makeInvoice(Contact $contact, array $extra = []): Invoice
    {
        return Invoice::create(array_merge([
            'invoice_number' => 'INV-'.strtoupper(uniqid()),
            'contact_id' => $contact->id,
            'status' => 'sent',
            'is_proforma' => false,
            'issue_date' => now()->subDays(20)->toDateString(),
            'due_date' => now()->subDays(10)->toDateString(),
            'total_amount' => '500000.00',
            'paid_amount' => '100000.00',
            'remaining_amount' => '400000.00',
        ], $extra));
    }

    public function test_overdue_invoices_are_marked_and_dunning_sms_is_staged_idempotently(): void
    {
        $contact = $this->makeContact();
        $invoice = $this->makeInvoice($contact);

        $this->artisan('voicereachos:process-overdue-invoices')->assertSuccessful();

        $invoice->refresh();
        $this->assertSame('overdue', $invoice->status);
        $this->assertSame(3, $invoice->dunning_level);
        $this->assertNotNull($invoice->last_dunning_at);
        $this->assertSame(1, MessageLog::where('reference_type', 'invoice_dunning')->where('reference_id', $invoice->id)->count());

        // Running again on the same day must not send a duplicate reminder.
        $this->artisan('voicereachos:process-overdue-invoices')->assertSuccessful();
        $this->assertSame(1, MessageLog::where('reference_type', 'invoice_dunning')->where('reference_id', $invoice->id)->count());
        $this->assertSame(3, $invoice->fresh()->dunning_level);
    }

    public function test_contact_merge_moves_records_combines_balances_and_soft_deletes_duplicate(): void
    {
        $primary = $this->makeContact('09123334455', [
            'credit_balance' => '50000.00',
            'total_debt' => '10000.00',
            'email' => null,
        ]);
        $duplicate = $this->makeContact('09123334455', [
            'credit_balance' => '20000.00',
            'total_debt' => '5000.00',
            'email' => 'dup@example.com',
            'notes' => 'یادداشت تکراری',
        ]);
        $invoice = $this->makeInvoice($duplicate);

        $response = $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/contacts/{$primary->id}/merge", [
                'duplicate_contact_id' => $duplicate->id,
            ])
            ->assertOk();

        $this->assertSame($primary->id, (int) $invoice->fresh()->contact_id);
        $this->assertEquals(70000, (float) $primary->fresh()->credit_balance);
        $this->assertEquals(15000, (float) $primary->fresh()->total_debt);
        $this->assertSame('dup@example.com', $primary->fresh()->email);
        $this->assertSoftDeleted('contacts', ['id' => $duplicate->id]);
        $this->assertDatabaseHas('contact_merges', [
            'primary_contact_id' => $primary->id,
            'merged_contact_id' => $duplicate->id,
            'merged_by' => $this->owner->id,
        ]);
        $this->assertGreaterThan(0, (int) ($response->json('moved')['invoices.contact_id'] ?? 0));

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/contacts/{$primary->id}/merge", [
                'duplicate_contact_id' => $primary->id,
            ])
            ->assertStatus(422);
    }

    public function test_nps_survey_is_sent_once_public_submission_and_summary_work(): void
    {
        $contact = $this->makeContact();
        $appointment = Appointment::create([
            'contact_id' => $contact->id,
            'service_id' => $this->service->id,
            'staff_id' => $this->staff->id,
            'status' => 'completed',
            'starts_at' => now()->subHours(3),
            'ends_at' => now()->subHours(2),
        ]);

        $this->artisan('voicereachos:send-nps-surveys')->assertSuccessful();
        $survey = NpsResponse::where('appointment_id', $appointment->id)->firstOrFail();
        $this->assertSame('sent', $survey->status);
        $this->assertSame(1, MessageLog::where('reference_type', 'nps_survey')->where('reference_id', $survey->id)->count());

        $this->artisan('voicereachos:send-nps-surveys')->assertSuccessful();
        $this->assertSame(1, NpsResponse::where('appointment_id', $appointment->id)->count());

        $this->getJson("/api/v1/feedback/{$survey->token}")->assertOk()->assertJsonPath('survey.status', 'sent');
        $this->postJson("/api/v1/feedback/{$survey->token}", ['score' => 10, 'comment' => 'عالی بود'])
            ->assertOk()
            ->assertJsonPath('survey.status', 'responded');
        $this->postJson("/api/v1/feedback/{$survey->token}", ['score' => 9])->assertStatus(422);

        $summary = $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/feedback-summary')
            ->assertOk()
            ->json('nps');
        $this->assertSame(1, $summary['total']);
        $this->assertEquals(100, $summary['nps']);
    }

    public function test_retention_recall_sends_once_and_skips_contacts_with_upcoming_appointments(): void
    {
        $inactive = $this->makeContact('09125556677');
        Appointment::create([
            'contact_id' => $inactive->id,
            'service_id' => $this->service->id,
            'staff_id' => $this->staff->id,
            'status' => 'completed',
            'starts_at' => now()->subDays(101),
            'ends_at' => now()->subDays(100),
        ]);

        $hasUpcoming = $this->makeContact('09125556688');
        Appointment::create([
            'contact_id' => $hasUpcoming->id,
            'service_id' => $this->service->id,
            'staff_id' => $this->staff->id,
            'status' => 'completed',
            'starts_at' => now()->subDays(101),
            'ends_at' => now()->subDays(100),
        ]);
        Appointment::create([
            'contact_id' => $hasUpcoming->id,
            'service_id' => $this->service->id,
            'staff_id' => $this->staff->id,
            'status' => 'scheduled',
            'starts_at' => now()->addDays(3),
            'ends_at' => now()->addDays(3)->addHour(),
        ]);

        $this->artisan('voicereachos:retention-recall --days=90')->assertSuccessful();
        $this->assertSame(1, MessageLog::where('reference_type', 'retention_recall')->where('reference_id', $inactive->id)->count());
        $this->assertNotNull($inactive->fresh()->last_recall_at);
        $this->assertSame(0, MessageLog::where('reference_type', 'retention_recall')->where('reference_id', $hasUpcoming->id)->count());

        $this->artisan('voicereachos:retention-recall --days=90')->assertSuccessful();
        $this->assertSame(1, MessageLog::where('reference_type', 'retention_recall')->where('reference_id', $inactive->id)->count());
    }

    public function test_multi_channel_inbox_creates_conversation_replies_and_accepts_inbound_webhook(): void
    {
        $contact = $this->makeContact('09129990011');

        $conversationId = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/inbox/conversations', [
                'channel' => 'sms',
                'contact_id' => $contact->id,
                'external_id' => $contact->phone_primary,
                'subject' => 'پیگیری نوبت',
            ])
            ->assertCreated()
            ->json('conversation.id');

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/inbox/conversations/{$conversationId}/messages", ['body' => 'سلام، نوبت شما تأیید شد.'])
            ->assertCreated()
            ->assertJsonPath('data.sender_type', 'user');

        $this->assertSame(1, MessageLog::where('reference_type', 'conversation')->where('reference_id', $conversationId)->count());

        // Webhook requires configured secret; missing or wrong secret is rejected.
        $this->postJson('/api/v1/inbox/webhook/sms', [
            'external_id' => $contact->phone_primary,
            'body' => 'بدون کلید',
        ])->assertStatus(503);

        config()->set('services.inbox.webhook_secret', 'test-inbox-secret');
        $this->postJson('/api/v1/inbox/webhook/sms', [
            'external_id' => $contact->phone_primary,
            'body' => 'کلید اشتباه',
        ], ['X-Inbox-Secret' => 'wrong'])->assertUnauthorized();

        $this->postJson('/api/v1/inbox/webhook/sms', [
            'external_id' => $contact->phone_primary,
            'body' => 'ممنون، حتماً می‌آیم.',
        ], ['X-Inbox-Secret' => 'test-inbox-secret'])->assertCreated();

        $conversation = Conversation::with('messages')->findOrFail($conversationId);
        $this->assertSame(2, $conversation->messages->count());
        $this->assertSame(1, $conversation->unread_count);
        $this->assertSame('web_chat', $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/inbox/conversations', ['channel' => 'web_chat', 'subject' => 'چت سایت'])
            ->assertCreated()
            ->json('conversation.channel'));

        $doctor = User::factory()->create(['status' => 'active']);
        $doctor->assignRole('doctor');
        $this->actingAs($doctor, 'sanctum')->getJson('/api/v1/inbox/conversations')->assertForbidden();
    }

    public function test_inbox_enforces_branch_boundary_for_list_show_create_reply_and_close(): void
    {
        $branchA = Branch::create(['name' => 'شعبه الف', 'code' => 'INB-A']);
        $branchB = Branch::create(['name' => 'شعبه ب', 'code' => 'INB-B']);

        $userA = User::factory()->create(['status' => 'active', 'branch_id' => $branchA->id]);
        $userA->assignRole('branch_manager');

        $contactA = $this->makeContact('09121110001', ['branch_id' => $branchA->id]);
        $contactB = $this->makeContact('09121110002', ['branch_id' => $branchB->id]);

        $conversationA = Conversation::create([
            'branch_id' => $branchA->id,
            'contact_id' => $contactA->id,
            'channel' => 'sms',
            'external_id' => $contactA->phone_primary,
            'status' => 'open',
        ]);
        $conversationB = Conversation::create([
            'branch_id' => $branchB->id,
            'contact_id' => $contactB->id,
            'channel' => 'sms',
            'external_id' => $contactB->phone_primary,
            'status' => 'open',
            'unread_count' => 2,
        ]);

        $list = $this->actingAs($userA, 'sanctum')
            ->getJson('/api/v1/inbox/conversations')
            ->assertOk()
            ->assertJsonCount(1, 'data');
        $this->assertSame($conversationA->id, (int) $list->json('data.0.id'));

        $this->actingAs($userA, 'sanctum')
            ->getJson("/api/v1/inbox/conversations/{$conversationB->id}")
            ->assertForbidden();

        $this->actingAs($userA, 'sanctum')
            ->postJson("/api/v1/inbox/conversations/{$conversationB->id}/messages", ['body' => 'پاسخ غیرمجاز'])
            ->assertForbidden();
        $this->assertSame(0, MessageLog::where('reference_type', 'conversation')->where('reference_id', $conversationB->id)->count());

        $this->actingAs($userA, 'sanctum')
            ->postJson("/api/v1/inbox/conversations/{$conversationB->id}/close")
            ->assertForbidden();
        $this->assertSame('open', $conversationB->fresh()->status);
        $this->assertSame(2, $conversationB->fresh()->unread_count);

        $this->actingAs($userA, 'sanctum')
            ->postJson('/api/v1/inbox/conversations', [
                'channel' => 'sms',
                'branch_id' => $branchB->id,
                'external_id' => '09121110009',
            ])
            ->assertForbidden();

        $this->actingAs($userA, 'sanctum')
            ->postJson('/api/v1/inbox/conversations', [
                'channel' => 'sms',
                'contact_id' => $contactB->id,
                'external_id' => $contactB->phone_primary,
            ])
            ->assertForbidden();

        // Same external id as another branch must create/return a conversation in the user's branch.
        $created = $this->actingAs($userA, 'sanctum')
            ->postJson('/api/v1/inbox/conversations', [
                'channel' => 'sms',
                'external_id' => $contactB->phone_primary,
                'subject' => 'گفت‌وگوی شعبه الف',
            ])
            ->assertCreated()
            ->assertJsonPath('conversation.branch_id', $branchA->id);
        $this->assertNotSame($conversationB->id, (int) $created->json('conversation.id'));
        $this->assertSame($branchA->id, (int) $created->json('conversation.branch_id'));

        $this->actingAs($userA, 'sanctum')
            ->getJson("/api/v1/inbox/conversations/{$conversationA->id}")
            ->assertOk();
        $this->actingAs($userA, 'sanctum')
            ->postJson("/api/v1/inbox/conversations/{$conversationA->id}/messages", ['body' => 'پاسخ مجاز'])
            ->assertCreated();
        $this->actingAs($userA, 'sanctum')
            ->postJson("/api/v1/inbox/conversations/{$conversationA->id}/close")
            ->assertOk();

        // Owner without a branch can still see all conversations.
        $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/inbox/conversations')
            ->assertOk()
            ->assertJsonCount(3, 'data');
    }

    public function test_dunning_respects_dnc_consent_and_allowed_sending_hours(): void
    {
        $dncContact = $this->makeContact('09130000001');
        app(DNCChecker::class)->optOut($dncContact->phone_primary, 'manual');
        $dncInvoice = $this->makeInvoice($dncContact);

        $noConsent = $this->makeContact('09130000002', ['sms_consent' => false]);
        $noConsentInvoice = $this->makeInvoice($noConsent);

        $allowed = $this->makeContact('09130000003');
        $allowedInvoice = $this->makeInvoice($allowed);

        $this->artisan('voicereachos:process-overdue-invoices')->assertSuccessful();

        $this->assertSame(0, MessageLog::where('reference_type', 'invoice_dunning')->where('reference_id', $dncInvoice->id)->count());
        $this->assertSame(0, MessageLog::where('reference_type', 'invoice_dunning')->where('reference_id', $noConsentInvoice->id)->count());
        $this->assertSame(1, MessageLog::where('reference_type', 'invoice_dunning')->where('reference_id', $allowedInvoice->id)->count());
        $this->assertSame(0, (int) $dncInvoice->fresh()->dunning_level);
        $this->assertSame(0, (int) $noConsentInvoice->fresh()->dunning_level);
        $this->assertSame(3, (int) $allowedInvoice->fresh()->dunning_level);

        // Outside allowed sending hours no reminder may go out.
        Carbon::setTestNow(Carbon::parse('2026-12-17 23:00:00', 'Asia/Tehran'));
        $lateContact = $this->makeContact('09130000004');
        $lateInvoice = $this->makeInvoice($lateContact);

        $this->artisan('voicereachos:process-overdue-invoices')->assertSuccessful();

        $this->assertSame(0, MessageLog::where('reference_type', 'invoice_dunning')->where('reference_id', $lateInvoice->id)->count());
        $this->assertSame(0, (int) $lateInvoice->fresh()->dunning_level);
    }

    public function test_nps_surveys_respect_dnc_consent_and_allowed_sending_hours(): void
    {
        $dncContact = $this->makeContact('09131000001');
        app(DNCChecker::class)->optOut($dncContact->phone_primary, 'manual');
        $dncAppointment = $this->makeCompletedAppointment($dncContact, now()->subHours(3), now()->subHours(2));

        $noConsent = $this->makeContact('09131000002', ['sms_consent' => false]);
        $noConsentAppointment = $this->makeCompletedAppointment($noConsent, now()->subHours(3), now()->subHours(2));

        $allowed = $this->makeContact('09131000003');
        $allowedAppointment = $this->makeCompletedAppointment($allowed, now()->subHours(3), now()->subHours(2));

        $this->artisan('voicereachos:send-nps-surveys')->assertSuccessful();

        $this->assertSame(0, NpsResponse::where('appointment_id', $dncAppointment->id)->count());
        $this->assertSame(0, NpsResponse::where('appointment_id', $noConsentAppointment->id)->count());
        $survey = NpsResponse::where('appointment_id', $allowedAppointment->id)->firstOrFail();
        $this->assertSame(1, MessageLog::where('reference_type', 'nps_survey')->where('reference_id', $survey->id)->count());

        Carbon::setTestNow(Carbon::parse('2026-12-17 23:00:00', 'Asia/Tehran'));
        $late = $this->makeContact('09131000004');
        $lateAppointment = $this->makeCompletedAppointment($late, now()->subHours(3), now()->subHours(2));

        $this->artisan('voicereachos:send-nps-surveys')->assertSuccessful();

        $this->assertSame(0, NpsResponse::where('appointment_id', $lateAppointment->id)->count());
        $this->assertSame(1, NpsResponse::count());
    }

    public function test_retention_recalls_respect_dnc_consent_and_allowed_sending_hours(): void
    {
        $dncContact = $this->makeContact('09132000001');
        app(DNCChecker::class)->optOut($dncContact->phone_primary, 'manual');
        $this->makeCompletedAppointment($dncContact, now()->subDays(101), now()->subDays(100));

        $noConsent = $this->makeContact('09132000002', ['sms_consent' => false]);
        $this->makeCompletedAppointment($noConsent, now()->subDays(101), now()->subDays(100));

        $allowed = $this->makeContact('09132000003');
        $this->makeCompletedAppointment($allowed, now()->subDays(101), now()->subDays(100));

        $this->artisan('voicereachos:retention-recall --days=90')->assertSuccessful();

        $this->assertSame(0, MessageLog::where('reference_type', 'retention_recall')->where('reference_id', $dncContact->id)->count());
        $this->assertSame(0, MessageLog::where('reference_type', 'retention_recall')->where('reference_id', $noConsent->id)->count());
        $this->assertSame(1, MessageLog::where('reference_type', 'retention_recall')->where('reference_id', $allowed->id)->count());
        $this->assertNull($dncContact->fresh()->last_recall_at);
        $this->assertNull($noConsent->fresh()->last_recall_at);
        $this->assertNotNull($allowed->fresh()->last_recall_at);

        Carbon::setTestNow(Carbon::parse('2026-12-17 23:00:00', 'Asia/Tehran'));
        $late = $this->makeContact('09132000004');
        $this->makeCompletedAppointment($late, now()->subDays(101), now()->subDays(100));

        $this->artisan('voicereachos:retention-recall --days=90')->assertSuccessful();

        $this->assertSame(0, MessageLog::where('reference_type', 'retention_recall')->where('reference_id', $late->id)->count());
        $this->assertNull($late->fresh()->last_recall_at);
    }

    public function test_health_probe_reports_database_cache_and_storage_status(): void
    {
        $this->getJson('/api/v1/health')
            ->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('checks.database', true)
            ->assertJsonPath('checks.cache', true)
            ->assertJsonPath('checks.storage', true);
    }
}
