<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class CustomStatus extends Model
{
    protected $fillable = [
        'entity_type',
        'name',
        'slug',
        'color',
        'icon',
        'sort_order',
        'is_default',
        'is_final',
        'locks_record',
        'converts_proforma',
        'cancels_scheduled_sms',
        'allowed_role_ids',
    ];

    protected function casts(): array
    {
        return [
            'is_default' => 'boolean',
            'is_final' => 'boolean',
            'locks_record' => 'boolean',
            'converts_proforma' => 'boolean',
            'cancels_scheduled_sms' => 'boolean',
            'allowed_role_ids' => 'array',
        ];
    }

    public function canUserTransition(User $user): bool
    {
        if ($user->hasRole('owner')) {
            return true;
        }

        $allowed = $this->allowed_role_ids;
        if (empty($allowed)) {
            return true;
        }

        $userRoleIds = $user->roles->pluck('id')->map(fn ($id) => (int) $id)->all();

        return count(array_intersect($userRoleIds, array_map('intval', $allowed))) > 0;
    }
}
