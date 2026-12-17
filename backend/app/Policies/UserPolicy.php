<?php

namespace App\Policies;

use App\Models\User;

final class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('users.view');
    }

    public function view(User $user, User $model): bool
    {
        if ($user->id === $model->id) {
            return true;
        }

        return $user->can('users.view');
    }

    public function create(User $user): bool
    {
        return $user->can('users.create');
    }

    public function update(User $user, User $model): bool
    {
        // Non-owners must never modify or take over an owner account
        if ($model->hasRole('owner') && ! $user->hasRole('owner')) {
            return false;
        }

        if ($user->id === $model->id) {
            return true;
        }

        return $user->can('users.update');
    }

    public function delete(User $user, User $model): bool
    {
        if ($user->id === $model->id) {
            return false; // cannot delete own account
        }

        if ($model->hasRole('owner') && ! $user->hasRole('owner')) {
            return false;
        }

        return $user->can('users.delete');
    }
}
