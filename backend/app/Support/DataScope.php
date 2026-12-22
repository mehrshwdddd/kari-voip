<?php

namespace App\Support;

use App\Models\User;
use App\Services\RBAC\PermissionCatalogService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Centralized, fail-closed branch data-scope checks.
 *
 * Rules:
 *  - Owners always have access.
 *  - Users with an explicit organization-wide scope ("all") have access.
 *  - Everyone else must belong to the record's branch.
 *  - A record without a branch is only visible to users without a branch
 *    (or users with an explicit "all" scope).
 */
final class DataScope
{
    public static function hasExplicitAllScope(?User $user, string $module = 'contacts'): bool
    {
        if (! $user) {
            return false;
        }

        if ($user->hasRole('owner')) {
            return true;
        }

        foreach ($user->roles as $role) {
            $rawScopes = $role->getAttribute('data_scopes');
            $scopes = is_array($rawScopes) ? $rawScopes : json_decode((string) $rawScopes, true);
            if (is_array($scopes) && ($scopes[$module] ?? null) === PermissionCatalogService::SCOPE_ALL) {
                return true;
            }
        }

        $canAll = config('permission.cache') !== null
            ? $user->can("{$module}.view.all") || $user->can('view-reports') && $module === 'reports'
            : $user->can("{$module}.view.all");

        return $canAll;
    }

    public static function allowsBranch(?User $user, ?int $branchId, string $module = 'contacts'): bool
    {
        if (! $user) {
            return false;
        }

        if (self::hasExplicitAllScope($user, $module)) {
            return true;
        }

        if ($user->branch_id === null) {
            return $branchId === null;
        }

        return $branchId !== null && (int) $branchId === (int) $user->branch_id;
    }

    public static function requireBranch(?User $user, ?int $branchId, string $module = 'contacts', string $message = 'شما به اطلاعات این شعبه دسترسی ندارید.'): void
    {
        abort_unless(self::allowsBranch($user, $branchId, $module), 403, $message);
    }

    /**
     * Force branch_id to the user's own branch for non-global-scope users.
     */
    public static function enforceBranchInput(?User $user, ?int $requestedBranchId, string $module = 'contacts'): ?int
    {
        if (! $user) {
            return null;
        }

        if (self::hasExplicitAllScope($user, $module)) {
            return $requestedBranchId ?? $user->branch_id;
        }

        return $user->branch_id;
    }

    /**
     * Apply a simple branch constraint to a query for non-global-scope users.
     *
     * @param  Builder<covariant Model>  $query
     * @return Builder<covariant Model>
     */
    public static function constrainQuery(Builder $query, ?User $user, string $module = 'contacts', string $branchColumn = 'branch_id'): Builder
    {
        if (! $user) {
            return $query->whereRaw('1 = 0');
        }

        if (self::hasExplicitAllScope($user, $module)) {
            return $query;
        }

        if ($user->branch_id === null) {
            return $query->whereNull($branchColumn);
        }

        return $query->where($branchColumn, $user->branch_id);
    }
}
