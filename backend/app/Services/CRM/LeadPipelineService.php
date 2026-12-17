<?php

namespace App\Services\CRM;

use App\Enums\ContactSourceEnum;
use App\Enums\ContactStatusEnum;
use App\Models\Contact;
use App\Models\Lead;
use App\Models\LeadActivity;
use App\Models\LeadStage;
use App\Models\User;
use App\Services\WebhookDispatcherService;
use App\Services\Workflows\WorkflowEngineService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class LeadPipelineService
{
    /** @var array<int, array{name: string, slug: string, color: string, sort_order: int, is_won: bool, is_lost: bool}> */
    private const DEFAULT_STAGES = [
        ['name' => 'جدید', 'slug' => 'new', 'color' => '#3B82F6', 'sort_order' => 1, 'is_won' => false, 'is_lost' => false],
        ['name' => 'تماس گرفته شده', 'slug' => 'contacted', 'color' => '#8B5CF6', 'sort_order' => 2, 'is_won' => false, 'is_lost' => false],
        ['name' => 'واجد شرایط', 'slug' => 'qualified', 'color' => '#F59E0B', 'sort_order' => 3, 'is_won' => false, 'is_lost' => false],
        ['name' => 'پیشنهاد ارسال شد', 'slug' => 'proposal', 'color' => '#0EA5E9', 'sort_order' => 4, 'is_won' => false, 'is_lost' => false],
        ['name' => 'موفق (تبدیل شد)', 'slug' => 'won', 'color' => '#10B981', 'sort_order' => 5, 'is_won' => true, 'is_lost' => false],
        ['name' => 'ناموفق', 'slug' => 'lost', 'color' => '#EF4444', 'sort_order' => 6, 'is_won' => false, 'is_lost' => true],
    ];

    /**
     * @return array<int, LeadStage>
     */
    public function ensureDefaultStages(): array
    {
        foreach (self::DEFAULT_STAGES as $stage) {
            LeadStage::firstOrCreate(['slug' => $stage['slug']], $stage);
        }

        return LeadStage::where('is_active', true)->orderBy('sort_order')->orderBy('id')->get()->all();
    }

    public function defaultStage(): LeadStage
    {
        $this->ensureDefaultStages();

        return LeadStage::where('slug', 'new')->firstOrFail();
    }

    public function wonStage(): LeadStage
    {
        $this->ensureDefaultStages();

        return LeadStage::where('is_won', true)->orderBy('sort_order')->firstOrFail();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function createLead(array $data, ?User $user = null): Lead
    {
        $stage = isset($data['stage_id'])
            ? LeadStage::findOrFail((int) $data['stage_id'])
            : $this->defaultStage();

        $lead = Lead::create([
            'branch_id' => $data['branch_id'] ?? $user?->branch_id,
            'contact_id' => $data['contact_id'] ?? null,
            'title' => $data['title'],
            'contact_name' => $data['contact_name'] ?? null,
            'phone' => $data['phone'] ?? null,
            'email' => $data['email'] ?? null,
            'source' => $data['source'] ?? 'manual',
            'stage_id' => $stage->id,
            'assigned_user_id' => $data['assigned_user_id'] ?? $user?->id,
            'value_amount' => $data['value_amount'] ?? 0,
            'currency' => $data['currency'] ?? 'IRT',
            'status' => $stage->is_won ? 'won' : ($stage->is_lost ? 'lost' : 'open'),
            'priority' => $data['priority'] ?? 'medium',
            'next_follow_up_at' => $data['next_follow_up_at'] ?? null,
            'last_activity_at' => now(),
            'notes' => $data['notes'] ?? null,
            'created_by' => $user?->id,
        ]);

        $this->logActivity($lead, 'system', 'ثبت سرنخ', 'سرنخ در قیف فروش ایجاد شد.', $user);

        app(WebhookDispatcherService::class)->dispatchAsync('lead.created', [
            'lead_id' => $lead->id,
            'title' => $lead->title,
            'phone' => $lead->phone,
            'stage_id' => $lead->stage_id,
            'source' => $lead->source,
        ]);
        app(WorkflowEngineService::class)->fire('lead.created', [
            'lead_id' => $lead->id,
            'title' => $lead->title,
            'phone' => $lead->phone,
            'value_amount' => (float) $lead->value_amount,
        ]);

        return $lead->load(['stage', 'assignedUser:id,name', 'creator:id,name', 'activities.user:id,name']);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateLead(Lead $lead, array $data, ?User $user = null): Lead
    {
        if (isset($data['stage_id']) && (int) $data['stage_id'] !== (int) $lead->stage_id) {
            $stage = LeadStage::findOrFail((int) $data['stage_id']);
            $this->moveToStage($lead, $stage, $user, $data['stage_note'] ?? null);
            unset($data['stage_id'], $data['stage_note']);
        }

        $lead->update($data);

        return $lead->fresh(['stage', 'assignedUser:id,name', 'creator:id,name', 'activities.user:id,name']);
    }

    public function moveToStage(Lead $lead, LeadStage $stage, ?User $user = null, ?string $note = null): Lead
    {
        $lead->loadMissing('stage');

        if ((int) $lead->stage_id === (int) $stage->id) {
            return $lead;
        }

        $oldStage = $lead->stage;
        $status = $stage->is_won ? 'won' : ($stage->is_lost ? 'lost' : 'open');

        $lead->update([
            'stage_id' => $stage->id,
            'status' => $status,
            'last_activity_at' => now(),
            'lost_reason' => $stage->is_lost ? ($note ?: $lead->lost_reason) : null,
        ]);

        $this->logActivity(
            $lead,
            'stage_change',
            'تغییر مرحله قیف فروش',
            trim(($oldStage?->name ?? '-').' ← '.$stage->name.($note ? " — {$note}" : '')),
            $user,
            [
                'from_stage_id' => $oldStage?->id,
                'from_stage_name' => $oldStage?->name,
                'to_stage_id' => $stage->id,
                'to_stage_name' => $stage->name,
            ]
        );

        app(WebhookDispatcherService::class)->dispatchAsync('lead.stage_changed', [
            'lead_id' => $lead->id,
            'from_stage_id' => $oldStage?->id,
            'to_stage_id' => $stage->id,
            'status' => $status,
        ]);
        app(WorkflowEngineService::class)->fire('lead.stage_changed', [
            'lead_id' => $lead->id,
            'stage' => $stage->slug,
            'status' => $status,
        ]);

        return $lead->fresh(['stage', 'assignedUser:id,name', 'creator:id,name', 'activities.user:id,name']);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function addActivity(Lead $lead, array $data, ?User $user = null): LeadActivity
    {
        $activity = $this->logActivity(
            $lead,
            (string) ($data['type'] ?? 'note'),
            $data['title'] ?? null,
            $data['description'] ?? null,
            $user,
            $data['metadata'] ?? null
        );

        $updates = ['last_activity_at' => now()];
        if (! empty($data['next_follow_up_at'])) {
            $updates['next_follow_up_at'] = $data['next_follow_up_at'];
        }
        $lead->update($updates);

        return $activity->load('user:id,name');
    }

    public function convertToContact(Lead $lead, ?User $user = null): Contact
    {
        if ($lead->converted_contact_id) {
            return Contact::findOrFail($lead->converted_contact_id);
        }

        $phone = trim((string) ($lead->phone ?? ''));
        if ($phone === '') {
            throw ValidationException::withMessages([
                'phone' => ['برای تبدیل سرنخ به مشتری، شماره تماس الزامی است.'],
            ]);
        }

        return DB::transaction(function () use ($lead, $user, $phone): Contact {
            $locked = Lead::whereKey($lead->id)->lockForUpdate()->firstOrFail();

            if ($locked->converted_contact_id) {
                return Contact::findOrFail($locked->converted_contact_id);
            }

            $contact = Contact::wherePhone($phone)->first();
            if (! $contact) {
                $name = trim((string) ($locked->contact_name ?: $locked->title));
                $parts = preg_split('/\s+/u', $name, 2) ?: [];
                $source = match ($locked->source) {
                    'call', 'ivr' => ContactSourceEnum::CALL,
                    'referral' => ContactSourceEnum::REFERRAL,
                    'campaign' => ContactSourceEnum::CAMPAIGN,
                    default => ContactSourceEnum::ONLINE,
                };

                $contact = Contact::create([
                    'branch_id' => $locked->branch_id,
                    'first_name' => $parts[0] ?? 'سرنخ',
                    'last_name' => $parts[1] ?? null,
                    'phone_primary' => $phone,
                    'email' => $locked->email,
                    'status' => ContactStatusEnum::ACTIVE,
                    'source' => $source,
                    'assigned_user_id' => $locked->assigned_user_id,
                    'notes' => $locked->notes,
                    'created_by' => $user?->id ?? $locked->created_by,
                ]);
            }

            $wonStage = $this->wonStage();
            $oldStage = $locked->stage;

            $locked->update([
                'contact_id' => $locked->contact_id ?? $contact->id,
                'converted_contact_id' => $contact->id,
                'converted_at' => now(),
                'stage_id' => $wonStage->id,
                'status' => 'won',
                'last_activity_at' => now(),
                'lost_reason' => null,
            ]);

            $this->logActivity(
                $locked,
                'conversion',
                'تبدیل سرنخ به مشتری',
                "سرنخ به مخاطب «{$contact->full_name}» تبدیل شد.",
                $user,
                [
                    'contact_id' => $contact->id,
                    'from_stage_id' => $oldStage?->id,
                    'to_stage_id' => $wonStage->id,
                ]
            );

            app(WebhookDispatcherService::class)->dispatchAsync('lead.converted', [
                'lead_id' => $locked->id,
                'contact_id' => $contact->id,
                'phone' => $contact->phone_primary,
            ]);
            app(WorkflowEngineService::class)->fire('lead.converted', [
                'lead_id' => $locked->id,
                'contact_id' => $contact->id,
            ]);

            return $contact;
        });
    }

    /**
     * @param  array<string, mixed>|null  $metadata
     */
    private function logActivity(
        Lead $lead,
        string $type,
        ?string $title,
        ?string $description,
        ?User $user = null,
        ?array $metadata = null
    ): LeadActivity {
        return LeadActivity::create([
            'lead_id' => $lead->id,
            'user_id' => $user?->id,
            'type' => $type,
            'title' => $title,
            'description' => $description,
            'metadata' => $metadata,
        ]);
    }
}
