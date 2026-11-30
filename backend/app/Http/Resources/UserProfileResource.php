<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class UserProfileResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'voip_extension' => $this->settings['voip_extension'] ?? null,
            'status' => $this->status?->value ?? $this->status,
            'presence_status' => $this->presence_status ?? 'available',
            'branch_id' => $this->branch_id,
            'branch' => $this->whenLoaded('branch'),
            'roles' => $this->whenLoaded('roles', fn () => $this->getRoleNames()->values()->all(), fn () => $this->getRoleNames()->values()->all()),
            'permissions' => $this->getAllPermissions()->pluck('name')->values()->all(),
            'two_factor_enabled' => ! empty($this->two_factor_secret),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
