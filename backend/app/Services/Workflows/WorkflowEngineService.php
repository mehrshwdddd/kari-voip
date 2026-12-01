<?php

namespace App\Services\Workflows;

use App\Jobs\SendSmsJob;
use App\Models\Appointment;
use App\Models\AutomationWorkflow;
use App\Models\AutomationWorkflowLog;
use App\Models\Contact;
use App\Models\Task;
use App\Services\Billing\InvoiceService;
use App\Services\Notifications\NotificationService;
use Throwable;

/**
 * Real Event-Driven Workflow Automation Engine:
 * Matches active workflows by trigger_event, evaluates conditions, and executes chained actions:
 * - create_invoice
 * - create_followup_appointment
 * - send_sms
 * - create_task
 * - send_notification
 */
final class WorkflowEngineService
{
    public function __construct(
        private readonly InvoiceService $invoiceService,
        private readonly NotificationService $notifications
    ) {}

    /**
     * Dispatch all active workflows matching a domain event.
     *
     * @param  array<string, mixed>  $payload
     * @return array<int, AutomationWorkflowLog>
     */
    public function fire(string $triggerEvent, array $payload): array
    {
        $workflows = AutomationWorkflow::query()
            ->where('trigger_event', $triggerEvent)
            ->where('is_active', true)
            ->get();

        $logs = [];
        foreach ($workflows as $workflow) {
            $logs[] = $this->runWorkflow($workflow, $payload);
        }

        return $logs;
    }

    /**
     * Execute a single workflow against a payload (used by both live events & test runner).
     *
     * @param  array<string, mixed>  $payload
     */
    public function runWorkflow(AutomationWorkflow $workflow, array $payload): AutomationWorkflowLog
    {
        if (! $this->matchesConditions($workflow->conditions ?? [], $payload)) {
            return AutomationWorkflowLog::create([
                'workflow_id' => $workflow->id,
                'trigger_event' => $workflow->trigger_event,
                'trigger_payload' => $payload,
                'executed_actions' => [],
                'status' => 'skipped',
                'created_at' => now(),
            ]);
        }

        $executed = [];

        try {
            foreach ((array) $workflow->actions as $action) {
                $type = (string) ($action['type'] ?? '');
                $config = (array) ($action['config'] ?? []);
                $executed[] = $this->executeAction($type, $config, $payload, $workflow);
            }

            $workflow->increment('executions_count');
            $workflow->forceFill(['last_executed_at' => now()])->save();

            return AutomationWorkflowLog::create([
                'workflow_id' => $workflow->id,
                'trigger_event' => $workflow->trigger_event,
                'trigger_payload' => $payload,
                'executed_actions' => $executed,
                'status' => 'success',
                'created_at' => now(),
            ]);
        } catch (Throwable $e) {
            return AutomationWorkflowLog::create([
                'workflow_id' => $workflow->id,
                'trigger_event' => $workflow->trigger_event,
                'trigger_payload' => $payload,
                'executed_actions' => $executed,
                'status' => 'failed',
                'error_message' => $e->getMessage(),
                'created_at' => now(),
            ]);
        }
    }

    /**
     * @param  array<int, array<string, mixed>>  $conditions
     * @param  array<string, mixed>  $payload
     */
    private function matchesConditions(array $conditions, array $payload): bool
    {
        foreach ($conditions as $cond) {
            $field = (string) ($cond['field'] ?? '');
            $op = (string) ($cond['operator'] ?? 'equals');
            $expected = $cond['value'] ?? null;
            if ($field === '') {
                continue;
            }
            $actual = data_get($payload, $field);

            $ok = match ($op) {
                'equals' => (string) $actual === (string) $expected,
                'not_equals' => (string) $actual !== (string) $expected,
                'gte' => (float) $actual >= (float) $expected,
                'lte' => (float) $actual <= (float) $expected,
                'contains' => str_contains(mb_strtolower((string) $actual), mb_strtolower((string) $expected)),
                default => true,
            };

            if (! $ok) {
                return false;
            }
        }

        return true;
    }

    /**
     * @param  array<string, mixed>  $config
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function executeAction(string $type, array $config, array $payload, AutomationWorkflow $workflow): array
    {
        $contactId = isset($payload['contact_id']) ? (int) $payload['contact_id'] : null;
        $contact = $contactId ? Contact::find($contactId) : null;

        if ($type === 'send_sms') {
            $phone = (string) ($payload['phone'] ?? $contact?->phone_primary ?? '');
            $template = (string) ($config['message'] ?? 'اطلاع‌رسانی خودکار از سامانه VoiceReach OS');
            $body = $this->interpolate($template, $payload, $contact);

            if ($phone !== '') {
                SendSmsJob::dispatch($phone, $body, $contact?->id, $workflow->branch_id, null, 'workflow');
            }

            return ['type' => 'send_sms', 'phone' => $phone, 'body' => $body];
        }

        if ($type === 'create_task') {
            $title = $this->interpolate((string) ($config['title'] ?? "پیگیری خودکار ({$workflow->name})"), $payload, $contact);
            $dueDays = max(0, (int) ($config['due_days'] ?? 1));

            $task = Task::create([
                'branch_id' => $workflow->branch_id,
                'title' => $title,
                'description' => $this->interpolate((string) ($config['description'] ?? ''), $payload, $contact),
                'priority' => (string) ($config['priority'] ?? 'high'),
                'status' => 'todo',
                'due_at' => now()->addDays($dueDays),
                'assigned_to' => isset($config['assigned_to']) ? (int) $config['assigned_to'] : null,
                'contact_id' => $contact?->id,
                'appointment_id' => isset($payload['appointment_id']) ? (int) $payload['appointment_id'] : null,
                'invoice_id' => isset($payload['invoice_id']) ? (int) $payload['invoice_id'] : null,
            ]);

            return ['type' => 'create_task', 'task_id' => $task->id, 'title' => $task->title];
        }

        if ($type === 'send_notification') {
            $title = $this->interpolate((string) ($config['title'] ?? $workflow->name), $payload, $contact);
            $body = $this->interpolate((string) ($config['body'] ?? 'گردش کار خودکار با موفقیت اجرا شد.'), $payload, $contact);
            $role = ! empty($config['role']) ? (string) $config['role'] : 'owner';

            $sent = $this->notifications->sendToRole(
                $role,
                'workflow',
                $title,
                $body,
                (string) ($config['action_url'] ?? '/workflows'),
                ['workflow_id' => $workflow->id]
            );

            return ['type' => 'send_notification', 'role' => $role, 'recipients' => $sent];
        }

        if ($type === 'create_invoice' && $contact) {
            $amount = (float) ($config['amount'] ?? $payload['amount'] ?? 500000);
            $itemName = (string) ($config['item_name'] ?? $payload['service_name'] ?? 'خدمت ثبت‌شده از گردش کار');

            $invoice = $this->invoiceService->createInvoice([
                'contact_id' => $contact->id,
                'branch_id' => $workflow->branch_id ?? $contact->branch_id,
                'appointment_id' => $payload['appointment_id'] ?? null,
                'items' => [
                    ['name' => $itemName, 'quantity' => 1, 'unit_price' => $amount],
                ],
            ]);

            return ['type' => 'create_invoice', 'invoice_id' => $invoice->id, 'invoice_number' => $invoice->invoice_number];
        }

        if ($type === 'create_followup_appointment' && $contact) {
            $daysAfter = max(1, (int) ($config['days_after'] ?? 14));
            $sourceApt = isset($payload['appointment_id']) ? Appointment::find((int) $payload['appointment_id']) : null;
            if ($sourceApt) {
                $startsAt = now()->addDays($daysAfter)->setTime(10, 0);
                $newApt = Appointment::create([
                    'branch_id' => $sourceApt->branch_id,
                    'contact_id' => $contact->id,
                    'service_id' => $sourceApt->service_id,
                    'staff_id' => $sourceApt->staff_id,
                    'status' => 'confirmed',
                    'starts_at' => $startsAt,
                    'ends_at' => $startsAt->copy()->addMinutes(30),
                    'duration_minutes' => 30,
                    'price' => $sourceApt->price,
                    'total_amount' => $sourceApt->total_amount,
                    'notes' => "نوبت پیگیری خودکار ({$workflow->name})",
                ]);

                return ['type' => 'create_followup_appointment', 'appointment_id' => $newApt->id];
            }
        }

        return ['type' => $type, 'status' => 'noop'];
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function interpolate(string $text, array $payload, ?Contact $contact): string
    {
        $replacements = [
            '{customer_name}' => $contact ? trim("{$contact->first_name} {$contact->last_name}") : (string) ($payload['customer_name'] ?? 'مشتری گرامی'),
            '{phone}' => (string) ($payload['phone'] ?? $contact?->phone_primary ?? ''),
            '{invoice_number}' => (string) ($payload['invoice_number'] ?? ''),
            '{amount}' => isset($payload['amount']) ? number_format((float) $payload['amount']) : '',
            '{service_name}' => (string) ($payload['service_name'] ?? ''),
        ];

        return strtr($text, $replacements);
    }
}
