<?php

namespace App\Policies;

use App\Models\Lead;
use App\Models\User;

final class LeadPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('leads.view');
    }

    public function view(User $user, Lead $lead): bool
    {
        if (! $user->can('leads.view')) {
            return false;
        }

        if ($user->branch_id && $lead->branch_id && $user->branch_id !== $lead->branch_id) {
            return false;
        }

        return true;
    }

    public function create(User $user): bool
    {
        return $user->can('leads.manage');
    }

    public function update(User $user, Lead $lead): bool
    {
        if (! $user->can('leads.manage')) {
            return false;
        }

        if ($user->branch_id && $lead->branch_id && $user->branch_id !== $lead->branch_id) {
            return false;
        }

        return true;
    }

    public function delete(User $user, Lead $lead): bool
    {
        if (! $user->can('leads.delete')) {
            return false;
        }

        if ($user->branch_id && $lead->branch_id && $user->branch_id !== $lead->branch_id) {
            return false;
        }

        return true;
    }

    public function convert(User $user, Lead $lead): bool
    {
        return $this->update($user, $lead);
    }
}
