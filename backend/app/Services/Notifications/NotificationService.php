<?php

namespace App\Services\Notifications;

use App\Models\User;
use App\Models\UserNotification;

final class NotificationService
{
    /**
     * Send an in-app notification to a specific user.
     *
     * @param  array<string, mixed>  $metadata
     */
    public function sendToUser(
        int $userId,
        string $category,
        string $title,
        ?string $body = null,
        ?string $actionUrl = null,
        array $metadata = []
    ): UserNotification {
        return UserNotification::create([
            'user_id' => $userId,
            'category' => $category,
            'title' => $title,
            'body' => $body,
            'action_url' => $actionUrl,
            'metadata' => $metadata,
        ]);
    }

    /**
     * Broadcast an in-app notification to all users having a role (or all active staff if null).
     *
     * @param  array<string, mixed>  $metadata
     */
    public function sendToRole(
        ?string $roleName,
        string $category,
        string $title,
        ?string $body = null,
        ?string $actionUrl = null,
        array $metadata = []
    ): int {
        $query = User::query();
        if ($roleName) {
            $query->whereHas('roles', fn ($q) => $q->where('name', $roleName));
        }

        $count = 0;
        foreach ($query->pluck('id') as $uid) {
            $this->sendToUser((int) $uid, $category, $title, $body, $actionUrl, $metadata);
            $count++;
        }

        return $count;
    }
}
