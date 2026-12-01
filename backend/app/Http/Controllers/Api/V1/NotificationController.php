<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\UserNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $query = UserNotification::query()->where('user_id', $userId);

        if ($request->filled('category') && $request->string('category')->toString() !== 'all') {
            $query->where('category', $request->string('category'));
        }
        if ($request->boolean('unread')) {
            $query->whereNull('read_at');
        }

        $items = $query->latest()->paginate($request->integer('per_page', 25));
        $unreadCount = UserNotification::where('user_id', $userId)->whereNull('read_at')->count();

        return response()->json([
            'unread_count' => $unreadCount,
            'notifications' => $items,
        ]);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        $count = UserNotification::where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->count();

        return response()->json(['unread_count' => $count]);
    }

    public function markAsRead(Request $request, UserNotification $notification): JsonResponse
    {
        if ($notification->user_id !== $request->user()->id) {
            return response()->json(['message' => 'دسترسی غیرمجاز.'], 403);
        }

        $notification->update(['read_at' => now()]);

        return response()->json(['message' => 'اعلان به عنوان خوانده‌شده علامت خورد.']);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        UserNotification::where('user_id', $request->user()->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json(['message' => 'تمامی اعلان‌ها خوانده شدند.']);
    }

    public function destroy(Request $request, UserNotification $notification): JsonResponse
    {
        if ($notification->user_id !== $request->user()->id) {
            return response()->json(['message' => 'دسترسی غیرمجاز.'], 403);
        }

        $notification->delete();

        return response()->json(['message' => 'اعلان حذف شد.']);
    }
}
