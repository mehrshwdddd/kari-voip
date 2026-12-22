<?php

namespace App\Services\CRM;

use App\Models\Contact;
use App\Models\ContactMerge;
use App\Models\User;
use App\Services\Billing\Money;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

final class ContactMergeService
{
    /**
     * Merge a duplicate contact into a primary contact in one transaction.
     *
     * @return array{primary_contact: Contact, moved: array<string, int>}
     */
    public function merge(Contact $primary, Contact $duplicate, User $user): array
    {
        if ($primary->id === $duplicate->id) {
            throw ValidationException::withMessages([
                'duplicate_contact_id' => ['نمی‌توانید یک مخاطب را با خودش ادغام کنید.'],
            ]);
        }

        return DB::transaction(function () use ($primary, $duplicate, $user): array {
            $ids = [$primary->id, $duplicate->id];
            sort($ids);
            $locked = DB::table('contacts')->whereIn('id', $ids)->orderBy('id')->lockForUpdate()->pluck('id');
            if ($locked->count() !== 2) {
                throw ValidationException::withMessages([
                    'duplicate_contact_id' => ['یکی از مخاطبان برای ادغام در دسترس نیست.'],
                ]);
            }

            /** @var Contact $primary */
            $primary = Contact::query()->findOrFail($primary->id);
            /** @var Contact $duplicate */
            $duplicate = Contact::query()->findOrFail($duplicate->id);

            $moved = [];
            $tableColumns = [
                'calls' => ['contact_id'],
                'appointments' => ['contact_id'],
                'invoices' => ['contact_id'],
                'payments' => ['contact_id'],
                'accounting_logs' => ['contact_id'],
                'journal_lines' => ['contact_id'],
                'tasks' => ['contact_id'],
                'contact_notes' => ['contact_id'],
                'contact_files' => ['contact_id'],
                'booking_waitlists' => ['contact_id'],
                'leads' => ['contact_id', 'converted_contact_id'],
                'clinical_visits' => ['contact_id'],
                'patient_access_logs' => ['contact_id'],
                'nps_responses' => ['contact_id'],
                'conversations' => ['contact_id'],
                'conversation_messages' => ['contact_id'],
                'message_logs' => ['contact_id'],
                'campaign_contacts' => ['contact_id'],
            ];

            foreach ($tableColumns as $table => $columns) {
                if (! Schema::hasTable($table)) {
                    continue;
                }
                foreach ($columns as $column) {
                    if (! Schema::hasColumn($table, $column)) {
                        continue;
                    }
                    $count = DB::table($table)->where($column, $duplicate->id)->update([$column => $primary->id]);
                    if ($count > 0) {
                        $moved["{$table}.{$column}"] = $count;
                    }
                }
            }

            // Merge tags pivot rows without duplicates.
            if (Schema::hasTable('contact_tag_pivot')) {
                $duplicateTags = DB::table('contact_tag_pivot')->where('contact_id', $duplicate->id)->pluck('tag_id')->all();
                if ($duplicateTags !== []) {
                    $existing = DB::table('contact_tag_pivot')->where('contact_id', $primary->id)->pluck('tag_id')->all();
                    $newTags = array_values(array_diff($duplicateTags, $existing));
                    foreach ($newTags as $tagId) {
                        DB::table('contact_tag_pivot')->insertOrIgnore([
                            'contact_id' => $primary->id,
                            'tag_id' => $tagId,
                        ]);
                    }
                    DB::table('contact_tag_pivot')->where('contact_id', $duplicate->id)->delete();
                    $moved['contact_tag_pivot.contact_id'] = count($duplicateTags);
                }
            }

            $primaryPhones = is_array($primary->phone_secondary) ? $primary->phone_secondary : [];
            $duplicatePhones = is_array($duplicate->phone_secondary) ? $duplicate->phone_secondary : [];
            if ($duplicate->phone_primary && $duplicate->phone_primary !== $primary->phone_primary) {
                $duplicatePhones[] = $duplicate->phone_primary;
            }
            $phones = array_values(array_unique(array_filter(array_merge($primaryPhones, $duplicatePhones))));
            $phones = array_values(array_filter($phones, fn ($phone) => $phone !== $primary->phone_primary));

            $notes = trim(implode("\n\n", array_filter([
                $primary->notes,
                $duplicate->notes ? "یادداشت مخاطب ادغام‌شده:\n".$duplicate->notes : null,
            ])));

            $primaryTags = is_array($primary->tags) ? $primary->tags : [];
            $duplicateTags = is_array($duplicate->tags) ? $duplicate->tags : [];
            $primaryCustom = is_array($primary->custom_fields) ? $primary->custom_fields : [];
            $duplicateCustom = is_array($duplicate->custom_fields) ? $duplicate->custom_fields : [];

            $primary->update([
                'phone_secondary' => $phones,
                'email' => $primary->email ?: $duplicate->email,
                'national_id' => $primary->national_id ?: $duplicate->national_id,
                'birth_date' => $primary->birth_date ?: $duplicate->birth_date,
                'gender' => $primary->gender ?: $duplicate->gender,
                'assigned_user_id' => $primary->assigned_user_id ?: $duplicate->assigned_user_id,
                'branch_id' => $primary->branch_id ?: $duplicate->branch_id,
                'is_vip' => (bool) ($primary->is_vip || $duplicate->is_vip),
                'credit_balance' => Money::format(Money::toMinor($primary->credit_balance) + Money::toMinor($duplicate->credit_balance)),
                'total_debt' => Money::format(Money::toMinor($primary->total_debt) + Money::toMinor($duplicate->total_debt)),
                'loyalty_points' => (int) $primary->loyalty_points + (int) $duplicate->loyalty_points,
                'no_show_count' => (int) $primary->no_show_count + (int) $duplicate->no_show_count,
                'tags' => array_values(array_unique(array_merge($primaryTags, $duplicateTags))),
                'custom_fields' => array_merge($duplicateCustom, $primaryCustom),
                'notes' => $notes ?: null,
                'last_contact_at' => $primary->last_contact_at && $duplicate->last_contact_at
                    ? ($primary->last_contact_at->greaterThan($duplicate->last_contact_at) ? $primary->last_contact_at : $duplicate->last_contact_at)
                    : ($primary->last_contact_at ?? $duplicate->last_contact_at),
            ]);

            ContactMerge::create([
                'primary_contact_id' => $primary->id,
                'merged_contact_id' => $duplicate->id,
                'merged_by' => $user->id,
                'merged_at' => now(),
            ]);

            $duplicate->update(['status' => 'inactive']);
            $duplicate->delete();

            return [
                'primary_contact' => $primary->fresh(['branch', 'assignedUser', 'tagPivots']),
                'moved' => $moved,
            ];
        });
    }
}
