<?php

namespace App\Policies;

use App\Models\Contact;
use App\Models\User;
use App\Support\DataScope;

final class ContactPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('contacts.view');
    }

    public function view(User $user, Contact $contact): bool
    {
        if (! $user->can('contacts.view')) {
            return false;
        }

        // Branch boundary check (BOLA prevention)
        if (! DataScope::allowsBranch($user, $contact->branch_id, 'contacts')) {
            return false;
        }

        return true;
    }

    public function create(User $user): bool
    {
        return $user->can('contacts.create');
    }

    public function update(User $user, Contact $contact): bool
    {
        if (! $user->can('contacts.update')) {
            return false;
        }

        if (! DataScope::allowsBranch($user, $contact->branch_id, 'contacts')) {
            return false;
        }

        return true;
    }

    public function delete(User $user, Contact $contact): bool
    {
        if (! $user->can('contacts.delete')) {
            return false;
        }

        if (! DataScope::allowsBranch($user, $contact->branch_id, 'contacts')) {
            return false;
        }

        return true;
    }
}
