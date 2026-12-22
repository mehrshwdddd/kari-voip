<?php

namespace App\Policies;

use App\Models\Campaign;
use App\Models\User;
use App\Support\DataScope;

final class CampaignPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('campaigns.view');
    }

    public function view(User $user, Campaign $campaign): bool
    {
        if (! $user->can('campaigns.view')) {
            return false;
        }

        if (! DataScope::allowsBranch($user, $campaign->branch_id, 'campaigns')) {
            return false;
        }

        return true;
    }

    public function create(User $user): bool
    {
        return $user->can('campaigns.manage');
    }

    public function update(User $user, Campaign $campaign): bool
    {
        if (! $user->can('campaigns.manage')) {
            return false;
        }

        if (! DataScope::allowsBranch($user, $campaign->branch_id, 'campaigns')) {
            return false;
        }

        return true;
    }

    public function delete(User $user, Campaign $campaign): bool
    {
        return $this->update($user, $campaign);
    }
}
