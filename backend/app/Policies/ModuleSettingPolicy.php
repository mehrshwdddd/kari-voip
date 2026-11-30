<?php

namespace App\Policies;

use App\Enums\RoleEnum;
use App\Models\User;

final class ModuleSettingPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole([
            RoleEnum::OWNER->value,
            RoleEnum::BRANCH_MANAGER->value,
            RoleEnum::RECEPTIONIST->value,
            RoleEnum::CALL_AGENT->value,
            RoleEnum::SALES_AGENT->value,
            RoleEnum::ACCOUNTANT->value,
            RoleEnum::MARKETING->value,
        ]);
    }

    public function update(User $user): bool
    {
        return $user->hasAnyRole([
            RoleEnum::OWNER->value,
            RoleEnum::BRANCH_MANAGER->value,
        ]);
    }
}
