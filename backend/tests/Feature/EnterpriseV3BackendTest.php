<?php

namespace Tests\Feature;

use App\Enums\RoleEnum;
use App\Models\Appointment;
use App\Models\AutomationWorkflow;
use App\Models\AutomationWorkflowLog;
use App\Models\Contact;
use App\Models\Invoice;
use App\Models\Service;
use App\Models\Staff;
use App\Models\Task;
use App\Models\User;
use App\Models\UserNotification;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

final class EnterpriseV3BackendTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private User $receptionist;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleAndPermissionSeeder::class);

        $this->owner = User::factory()->create(['email' => 'owner-v3@test.local']);
        $this->owner->assignRole(RoleEnum::OWNER->value);

        $this->receptionist = User::factory()->create(['email' => 'reception-v3@test.local']);
        $this->receptionist->assignRole(RoleEnum::RECEPTIONIST->value);
    }

    public function test_dynamic_custom_role_crud_and_system_role_protection(): void
    {
        $createRes = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/roles', [
                'name' => 'clinic_accountant',
                'display_name' => 'حسابدار کلینیک',
                'description' => 'دسترسی اختصاصی به بخش مالی و گزارش‌ها',
                'permissions' => ['invoices.view', 'invoices.create'],
            ])
            ->assertCreated()
            ->assertJsonPath('role.name', 'clinic_accountant');

        $roleId = (int) $createRes->json('role.id');

        $this->actingAs($this->owner, 'sanctum')
            ->putJson("/api/v1/roles/{$roleId}", [
                'display_name' => 'حسابدار ارشد کلینیک',
                'permissions' => ['invoices.view', 'invoices.create', 'reports.view'],
            ])
            ->assertOk()
            ->assertJsonPath('role.label', 'حسابدار ارشد کلینیک');

        $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/permissions')
            ->assertOk()
            ->assertJsonStructure(['permissions', 'grouped']);

        $this->actingAs($this->owner, 'sanctum')
            ->deleteJson("/api/v1/roles/{$roleId}")
            ->assertOk();

        // System role ('owner') must never be deletable
        $ownerRole = Role::where('name', 'owner')->firstOrFail();
        $this->actingAs($this->owner, 'sanctum')
            ->deleteJson("/api/v1/roles/{$ownerRole->id}")
            ->assertStatus(422);
    }

    public function test_tasks_crud_and_automatic_assignee_notification(): void
    {
        $taskRes = $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/tasks', [
                'title' => 'پیگیری تسویه فاکتور بیمار',
                'description' => 'تماس با مشتری جهت تایید رسید واریزی',
                'priority' => 'urgent',
                'assigned_to' => $this->receptionist->id,
            ])
            ->assertCreated()
            ->assertJsonPath('data.priority', 'urgent');

        $taskId = (int) $taskRes->json('data.id');

        // Verify assignee received a live notification
        $this->actingAs($this->receptionist, 'sanctum')
            ->getJson('/api/v1/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('unread_count', 1);

        $this->actingAs($this->receptionist, 'sanctum')
            ->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonPath('unread_count', 1)
            ->assertJsonCount(1, 'notifications.data');

        $this->actingAs($this->receptionist, 'sanctum')
            ->postJson('/api/v1/notifications/read-all')
            ->assertOk();

        $this->actingAs($this->receptionist, 'sanctum')
            ->getJson('/api/v1/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('unread_count', 0);

        // List tasks (verifies portable SQL priority sorting on SQLite & MySQL)
        $this->actingAs($this->owner, 'sanctum')
            ->getJson('/api/v1/tasks')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        // Mark task done
        $this->actingAs($this->owner, 'sanctum')
            ->putJson("/api/v1/tasks/{$taskId}", ['status' => 'done'])
            ->assertOk()
            ->assertJsonPath('data.status', 'done');

        $this->actingAs($this->owner, 'sanctum')
            ->deleteJson("/api/v1/tasks/{$taskId}")
            ->assertOk();
    }

    public function test_workflow_engine_executes_real_actions_on_appointment_completed(): void
    {
        $contact = Contact::create([
            'first_name' => 'نیما',
            'last_name' => 'مرادی',
            'phone_primary' => '09127778899',
        ]);

        $service = Service::create([
            'name' => 'مشاوره ایمپلنت',
            'duration_minutes' => 45,
            'buffer_minutes' => 15,
            'price' => 750000,
            'is_active' => true,
        ]);

        $staff = Staff::create([
            'name' => 'دکتر رضایی',
            'title' => 'متخصص',
            'is_active' => true,
        ]);

        // Create an active workflow triggered by appointment.completed
        $this->actingAs($this->owner, 'sanctum')
            ->postJson('/api/v1/automation-workflows', [
                'name' => 'صدور خودکار فاکتور و وظیفه پس از تکمیل نوبت',
                'trigger_event' => 'appointment.completed',
                'is_active' => true,
                'actions' => [
                    [
                        'type' => 'create_invoice',
                        'item_name' => 'ویزیت تخصصی',
                        'amount' => 750000,
                    ],
                    [
                        'type' => 'create_task',
                        'title' => 'پیگیری رضایت بیمار پس از ویزیت',
                        'priority' => 'high',
                    ],
                    [
                        'type' => 'send_notification',
                        'title' => 'اتوماسیون تکمیل نوبت اجرا شد',
                        'body' => 'فاکتور و وظیفه پیگیری به‌صورت خودکار ثبت شدند.',
                    ],
                ],
            ])
            ->assertCreated();

        $appointment = Appointment::create([
            'contact_id' => $contact->id,
            'service_id' => $service->id,
            'staff_id' => $staff->id,
            'created_by' => $this->owner->id,
            'starts_at' => now()->addHour(),
            'ends_at' => now()->addHours(2),
            'status' => 'scheduled',
        ]);

        // Transition appointment to completed -> fires WorkflowEngineService via Eloquent observer
        $appointment->update(['status' => 'completed']);

        $this->assertSame(1, Invoice::where('contact_id', $contact->id)->count());
        $this->assertSame(1, Task::where('appointment_id', $appointment->id)->count());
        $this->assertGreaterThanOrEqual(1, UserNotification::where('category', 'workflow')->count());
        $this->assertSame(1, AutomationWorkflowLog::where('status', 'success')->count());
        $this->assertSame(1, AutomationWorkflow::first()->executions_count);
    }
}
