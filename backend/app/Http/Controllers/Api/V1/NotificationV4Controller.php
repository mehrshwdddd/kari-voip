<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\NotificationBroadcast;
use App\Models\NotificationPreference;
use App\Models\NotificationUserSetting;
use App\Models\User;
use App\Services\Notifications\NotificationService;
use App\Support\DataScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

final class NotificationV4Controller extends Controller
{
    public function __construct(
        private readonly NotificationService $notifications
    ) {}

    public function getPreferences(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $prefs = NotificationPreference::where('user_id', $userId)->get()->keyBy('category');
        $settings = NotificationUserSetting::firstOrCreate(
            ['user_id' => $userId],
            [
                'quiet_hours_enabled' => false,
                'quiet_hours_start' => '22:00',
                'quiet_hours_end' => '08:00',
                'allow_urgent_during_quiet' => true,
            ]
        );

        return response()->json([
            'preferences' => $prefs,
            'quiet_hours' => $settings,
        ]);
    }

    public function savePreferences(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $validated = $request->validate([
            'preferences' => ['nullable', 'array'],
            'preferences.*.category' => ['required', 'string', 'max:32'],
            'preferences.*.channel_in_app' => ['boolean'],
            'preferences.*.channel_sound' => ['boolean'],
            'preferences.*.channel_sms' => ['boolean'],
            'preferences.*.channel_email' => ['boolean'],
            'quiet_hours' => ['nullable', 'array'],
            'quiet_hours.quiet_hours_enabled' => ['boolean'],
            'quiet_hours.quiet_hours_start' => ['nullable', 'string', 'max:8'],
            'quiet_hours.quiet_hours_end' => ['nullable', 'string', 'max:8'],
            'quiet_hours.allow_urgent_during_quiet' => ['boolean'],
        ]);

        foreach ($validated['preferences'] ?? [] as $item) {
            NotificationPreference::updateOrCreate(
                ['user_id' => $userId, 'category' => $item['category']],
                [
                    'channel_in_app' => (bool) ($item['channel_in_app'] ?? true),
                    'channel_sound' => (bool) ($item['channel_sound'] ?? true),
                    'channel_sms' => (bool) ($item['channel_sms'] ?? false),
                    'channel_email' => (bool) ($item['channel_email'] ?? false),
                ]
            );
        }

        if (! empty($validated['quiet_hours'])) {
            NotificationUserSetting::updateOrCreate(
                ['user_id' => $userId],
                [
                    'quiet_hours_enabled' => (bool) ($validated['quiet_hours']['quiet_hours_enabled'] ?? false),
                    'quiet_hours_start' => $validated['quiet_hours']['quiet_hours_start'] ?? '22:00',
                    'quiet_hours_end' => $validated['quiet_hours']['quiet_hours_end'] ?? '08:00',
                    'allow_urgent_during_quiet' => (bool) ($validated['quiet_hours']['allow_urgent_during_quiet'] ?? true),
                ]
            );
        }

        return response()->json(['message' => 'تنظیمات کانال‌های اعلان و ساعات سکوت ذخیره شد.']);
    }

    public function broadcasts(Request $request): JsonResponse
    {
        Gate::authorize('manage-broadcasts');

        $query = NotificationBroadcast::with('creator:id,name')->latest();
        $user = $request->user();
        if (! DataScope::hasExplicitAllScope($user, 'notifications')) {
            $query->whereHas('creator', function ($q) use ($user): void {
                $user->branch_id === null ? $q->whereNull('branch_id') : $q->where('branch_id', $user->branch_id);
            });
        }

        return response()->json([
            'data' => $query->limit(50)->get(),
        ]);
    }

    public function sendBroadcast(Request $request): JsonResponse
    {
        Gate::authorize('manage-broadcasts');

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'body' => ['required', 'string', 'max:2000'],
            'priority' => ['nullable', 'in:normal,high,urgent'],
            'severity' => ['nullable', 'in:info,success,warning,danger'],
            'target_type' => ['required', 'in:all,roles,branches,users'],
            'target_values' => ['nullable', 'array'],
            'channels' => ['nullable', 'array'],
            'action_url' => ['nullable', 'string', 'max:255'],
        ]);

        $query = User::query();
        $sender = $request->user();
        if (! DataScope::hasExplicitAllScope($sender, 'notifications')) {
            if ($sender->branch_id === null) {
                abort(403, 'شما مجوز ارسال اطلاعیه همگانی را ندارید.');
            }
            if (in_array($validated['target_type'], ['all', 'branches'], true)) {
                return response()->json([
                    'message' => 'ارسال اطلاعیه به کل سازمان یا سایر شعب فقط توسط مدیر کل مجاز است.',
                ], 403);
            }
            $query->where('branch_id', $sender->branch_id);
        }
        if ($validated['target_type'] === 'roles' && ! empty($validated['target_values'])) {
            $query->whereHas('roles', fn ($q) => $q->whereIn('name', $validated['target_values']));
        } elseif ($validated['target_type'] === 'branches' && ! empty($validated['target_values'])) {
            $query->whereIn('branch_id', $validated['target_values']);
        } elseif ($validated['target_type'] === 'users' && ! empty($validated['target_values'])) {
            $query->whereIn('id', $validated['target_values']);
        }

        $recipients = $query->get();
        $priority = $validated['priority'] ?? 'normal';
        $severity = $validated['severity'] ?? 'info';
        $channels = $validated['channels'] ?? ['in_app'];

        $broadcast = NotificationBroadcast::create([
            'created_by' => $request->user()->id,
            'title' => $validated['title'],
            'body' => $validated['body'],
            'category' => 'broadcast',
            'priority' => $priority,
            'severity' => $severity,
            'target_type' => $validated['target_type'],
            'target_values' => $validated['target_values'] ?? null,
            'channels' => $channels,
            'action_url' => $validated['action_url'] ?? null,
            'recipients_count' => $recipients->count(),
            'sent_at' => now(),
        ]);

        $smsSuppressedCount = 0;
        foreach ($recipients as $user) {
            $userSetting = NotificationUserSetting::where('user_id', $user->id)->first();
            $inQuiet = $userSetting ? $userSetting->isInQuietHours() : false;
            $allowSms = in_array('sms', $channels, true) && (! $inQuiet || ($priority === 'urgent' && ($userSetting?->allow_urgent_during_quiet ?? true)));
            if (in_array('sms', $channels, true) && ! $allowSms) {
                $smsSuppressedCount++;
            }

            $this->notifications->sendToUser(
                $user->id,
                'broadcast',
                $validated['title'],
                $validated['body'],
                $validated['action_url'] ?? '/notifications',
                [
                    'broadcast_id' => $broadcast->id,
                    'priority' => $priority,
                    'severity' => $severity,
                    'sms_dispatched' => $allowSms,
                ]
            );
        }

        return response()->json([
            'message' => "اطلاعیه همگانی برای {$recipients->count()} کاربر ارسال شد.",
            'data' => $broadcast,
            'sms_suppressed_by_quiet_hours' => $smsSuppressedCount,
        ], 201);
    }
}
