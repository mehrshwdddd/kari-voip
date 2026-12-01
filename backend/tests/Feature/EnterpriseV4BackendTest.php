<?php

namespace Tests\Feature;

use App\Enums\RoleEnum;
use App\Models\Appointment;
use App\Models\AutomationWorkflow;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\NotificationUserSetting;
use App\Models\Service;
use App\Models\Staff;
use App\Models\Task;
use App\Models\User;
use App\Models\WorkflowInstance;
use Carbon\Carbon;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

final class EnterpriseV4BackendTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);

        $this->owner = User::factory()->create(['email' => 'owner-v4@test.local']);
        $this->owner->assignRole(RoleEnum::OWNER->value);
    }

    public function test_data_scope_rbac_and_phone_masking(): void
    {
        $restrictedRole = Role::create([
            'name' => 'junior_telemarketer',
            'guard_name' => 'sanctum',
            'display_name' => 'بازاریاب تلفنی محدود',
            'max_discount_percent' => 10,
            'data_scopes' => json_encode(['contacts' => 'own']),
        ]);
        $restrictedRole->syncPermissions(['contacts.view', 'contacts.view.own']);

        $junior = User::factory()->create(['email' => 'junior@test.local']);
        $junior->assignRole($restrictedRole);

        Contact::create([
            'first_name' => 'مشتری مدیر',
            'phone_primary' => '09121112222',
            'created_by' => $this->owner->id,
        ]);

        Contact::create([
            'first_name' => 'مشتری بازاریاب',
            'phone_primary' => '09123334444',
            'created_by' => $junior->id,
        ]);

        $res = $this->actingAs($junior, 'sanctum')
            ->getJson('/api/v1/contacts')
            ->assertOk();

        // Junior only sees their own contact (1 record, not owner's) AND phone is masked!
        $res->assertJsonCount(1, 'data');
        $res->assertJsonPath('data.0.first_name', 'مشتری بازاریاب');
        $this->assertStringContainsString('***', (string) $res->json('data.0.phone_primary'));
    }

    public function test_status_builder_and_treasury_settings(): void
    {
        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/custom-statuses', [
                'entity_type' => 'invoice',
                'name' => 'تایید نهایی حسابداری',
                'color' => '#10b981',
                'locks_record' => true,
                'converts_proforma' => true,
            ])
            ->assertCreated()
            ->assertJsonPath('data.locks_record', true);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/treasury/bank-accounts', [
                'bank_name' => 'ملت',
                'owner_name' => 'شرکت ویس‌ریچ',
                'sheba_number' => 'IR120120000000001234567890',
            ])
            ->assertCreated();

        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/treasury/pos-terminals', [
                'title' => 'کارتخوان پذیرش ۱',
                'bank_name' => 'سامان',
                'terminal_id' => '98765432',
            ])
            ->assertCreated();

        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/treasury/preview-invoice-number', [
                'prefix' => 'VR-',
                'middle' => '1405',
                'padding' => 4,
            ])
            ->assertOk()
            ->assertJsonPath('preview', 'VR-1405-0001');
    }

    public function test_booking_engine_v4_slots_atomic_hold_waitlist_and_proforma_installments(): void
    {
        $contact = Contact::create([
            'first_name' => 'سارا',
            'last_name' => 'کاظمی',
            'phone_primary' => '09128889900',
        ]);

        $service = Service::create([
            'name' => 'مشاوره تخصصی',
            'duration_minutes' => 30,
            'buffer_minutes' => 10,
            'price' => 1200000,
            'is_active' => true,
        ]);

        $staff = Staff::create([
            'name' => 'دکتر امیری',
            'title' => 'متخصص',
            'is_active' => true,
        ]);

        $date = now()->addDays(2)->toDateString();

        $slotsRes = $this->actingAs($this->owner, 'sanctum')
            ->getJson("/api/v1/booking-v4/slots?service_id={$service->id}&staff_id={$staff->id}&date={$date}")
            ->assertOk()
            ->assertJsonPath('is_closed', false);

        $firstSlot = $slotsRes->json('slots.0.starts_at');
        $this->assertNotEmpty($firstSlot);

        // First SlotHold succeeds
        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/booking-v4/holds', [
                'service_id' => $service->id,
                'staff_id' => $staff->id,
                'starts_at' => $firstSlot,
                'contact_id' => $contact->id,
            ])
            ->assertCreated();

        // Duplicate concurrent SlotHold on same 1-capacity slot returns 409 Conflict!
        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/booking-v4/holds', [
                'service_id' => $service->id,
                'staff_id' => $staff->id,
                'starts_at' => $firstSlot,
            ])
            ->assertStatus(409);

        // Waitlist + Check-in/Check-out
        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/booking-v4/waitlists', [
                'contact_id' => $contact->id,
                'service_id' => $service->id,
                'preferred_date' => $date,
            ])
            ->assertCreated();

        $appt = Appointment::create([
            'contact_id' => $contact->id,
            'service_id' => $service->id,
            'staff_id' => $staff->id,
            'starts_at' => now()->addHours(3),
            'ends_at' => now()->addHours(4),
            'status' => 'confirmed',
        ]);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/appointments/{$appt->id}/check-in")
            ->assertOk();
        $this->assertNotNull($appt->fresh()->checked_in_at);

        // Proforma -> Official Invoice + 3 Installments
        $proforma = Invoice::create([
            'invoice_number' => 'PRF-1405-0001',
            'contact_id' => $contact->id,
            'status' => 'draft',
            'type' => 'service',
            'is_proforma' => true,
            'issue_date' => now()->toDateString(),
            'total_amount' => 3000000,
            'remaining_amount' => 3000000,
        ]);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$proforma->id}/convert-proforma")
            ->assertOk()
            ->assertJsonPath('data.is_proforma', false);

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/invoices/{$proforma->id}/installments", [
                'count' => 3,
                'first_due_date' => now()->addDays(15)->toDateString(),
            ])
            ->assertCreated()
            ->assertJsonCount(3, 'data');
    }

    public function test_stateful_workflow_graph_pauses_on_task_auto_advances_and_supports_goback(): void
    {
        $wf = AutomationWorkflow::create([
            'name' => 'فرایند پذیرش VIP',
            'trigger_event' => 'appointment.completed',
            'actions' => [],
            'is_active' => true,
        ]);

        $this->actingAs($this->owner, 'sanctum')
            ->putJson("/api/v1/stateful-workflows/{$wf->id}/graph", [
                'nodes' => [
                    ['node_key' => 'start', 'type' => 'START', 'label' => 'شروع'],
                    ['node_key' => 'cond_vip', 'type' => 'CONDITION', 'label' => 'مبلغ بالا؟', 'config' => ['condition_expression' => 'amount>=500000']],
                    ['node_key' => 'wait_task', 'type' => 'WAIT_FOR_TASK', 'label' => 'تماس پیگیری VIP', 'config' => ['title' => 'تماس با {client_name}', 'auto_advance' => true]],
                    ['node_key' => 'end', 'type' => 'END', 'label' => 'پایان'],
                ],
                'edges' => [
                    ['source_node_key' => 'start', 'target_node_key' => 'cond_vip'],
                    ['source_node_key' => 'cond_vip', 'target_node_key' => 'wait_task', 'condition' => 'بله'],
                    ['source_node_key' => 'cond_vip', 'target_node_key' => 'end', 'condition' => 'خیر'],
                    ['source_node_key' => 'wait_task', 'target_node_key' => 'end'],
                ],
            ])
            ->assertOk();

        // Start instance with amount=800000 -> passes condition -> pauses at wait_task!
        $startRes = $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/stateful-workflows/{$wf->id}/start", [
                'subject_type' => 'appointment',
                'subject_id' => 99,
                'context' => ['amount' => 800000, 'client_name' => 'مریم رضایی'],
            ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'waiting_task')
            ->assertJsonPath('data.current_node_key', 'wait_task');

        $instanceId = (int) $startRes->json('data.id');
        $task = Task::where('workflow_instance_id', $instanceId)->firstOrFail();
        $this->assertSame('تماس با مریم رضایی', $task->title);

        // Complete the task -> StatefulWorkflowEngine automatically advances instance to END (completed)!
        $this->actingAs($this->owner, 'sanctum')
            ->putJson("/api/v1/tasks/{$task->id}", [
                'status' => 'done',
                'outcome_notes' => 'مشتری بسیار راضی بود.',
            ])
            ->assertOk();

        $this->assertSame('completed', WorkflowInstance::find($instanceId)->status);

        // Test GoBack reverts from end back to wait_task
        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/stateful-workflows/instances/{$instanceId}/go-back")
            ->assertOk()
            ->assertJsonPath('data.current_node_key', 'wait_task');
    }

    public function test_pattern_sms_scheduled_cancel_quiet_hours_and_broadcast(): void
    {
        // Scheduled Pattern SMS + Cancel
        $smsRes = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/messages/send-pattern', [
                'to_address' => '09121234567',
                'pattern_code' => 'appointment-reminder-24h',
                'params' => ['name' => 'علی'],
                'scheduled_at' => now()->addHours(5)->toIso8601String(),
            ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'scheduled');

        $smsId = (int) $smsRes->json('data.id');

        $this->actingAs($this->owner, 'sanctum')
            ->postJson("/api/v1/messages/scheduled/{$smsId}/cancel")
            ->assertOk();

        $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/messages/balance')
            ->assertOk()
            ->assertJsonStructure(['provider', 'balance_rial', 'remaining_sms_estimate']);

        // Quiet Hours test (22:00 -> 08:00 overnight)
        $setting = NotificationUserSetting::create([
            'user_id' => $this->owner->id,
            'quiet_hours_enabled' => true,
            'quiet_hours_start' => '22:00',
            'quiet_hours_end' => '08:00',
            'allow_urgent_during_quiet' => true,
        ]);
        $this->assertTrue($setting->isInQuietHours(Carbon::parse('2026-12-01 23:30:00', 'Asia/Tehran')));
        $this->assertFalse($setting->isInQuietHours(Carbon::parse('2026-12-01 14:00:00', 'Asia/Tehran')));

        // Broadcast notification
        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/notifications/broadcasts', [
                'title' => 'بخشنامه تغییر شیفت',
                'body' => 'ساعات کاری هفته آینده تغییر کرد.',
                'priority' => 'urgent',
                'target_type' => 'all',
                'channels' => ['in_app', 'sms'],
            ])
            ->assertCreated()
            ->assertJsonPath('data.recipients_count', 1);
    }
}
