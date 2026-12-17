<?php

namespace App\Traits;

use App\Models\User;
use App\Services\RBAC\PermissionCatalogService;
use Illuminate\Database\Eloquent\Builder;

trait HasOwnershipScope
{
    /**
     * Filter an Eloquent query by the authenticated user's effective Data-Scope RBAC level.
     */
    public function scopeVisibleTo(
        Builder $query,
        ?User $user,
        string $module,
        string $assignedColumn = 'assigned_user_id',
        string $ownerColumn = 'created_by',
        string $branchColumn = 'branch_id'
    ): Builder {
        if (! $user) {
            return $query->whereRaw('1 = 0');
        }

        $scope = PermissionCatalogService::resolveScope($user, $module);

        if ($scope === PermissionCatalogService::SCOPE_ALL) {
            return $query;
        }

        if ($scope === PermissionCatalogService::SCOPE_BRANCH) {
            if ($user->branch_id) {
                return $query->where($branchColumn, $user->branch_id);
            }

            // Fail closed: a branch-scoped user without an assigned branch sees nothing
            return $query->whereRaw('1 = 0');
        }

        if ($scope === PermissionCatalogService::SCOPE_ASSIGNED) {
            return $query->where(function (Builder $q) use ($user, $assignedColumn, $ownerColumn): void {
                $q->where($assignedColumn, $user->id)
                    ->orWhere($ownerColumn, $user->id);
            });
        }

        // SCOPE_OWN
        return $query->where($ownerColumn, $user->id);
    }
}
