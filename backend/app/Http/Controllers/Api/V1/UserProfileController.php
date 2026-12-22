<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdatePasswordRequest;
use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\UserProfileResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Laravel\Sanctum\PersonalAccessToken;

final class UserProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user()->load('branch', 'roles');

        return response()->json([
            'data' => new UserProfileResource($user),
        ]);
    }

    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validated();

        if (array_key_exists('voip_extension', $validated)) {
            $settings = is_array($user->settings) ? $user->settings : [];
            $settings['voip_extension'] = $validated['voip_extension'];
            $user->settings = $settings;
            unset($validated['voip_extension']);
        }

        $user->fill($validated);
        $user->save();

        return response()->json([
            'message' => 'پروفایل کاربری با موفقیت به‌روزرسانی شد.',
            'data' => new UserProfileResource($user->fresh()->load('branch', 'roles')),
        ]);
    }

    public function updatePassword(UpdatePasswordRequest $request): JsonResponse
    {
        $user = $request->user();

        if (! Hash::check((string) $request->validated('current_password'), (string) $user->password)) {
            return response()->json([
                'message' => 'رمز عبور فعلی اشتباه است.',
                'errors' => ['current_password' => ['رمز عبور فعلی صحیح نیست.']],
            ], 422);
        }

        $user->forceFill([
            'password' => Hash::make((string) $request->validated('password')),
        ])->save();

        app(AuthController::class)->revokeOtherSessions($request, $user);

        return response()->json([
            'message' => 'رمز عبور با موفقیت تغییر یافت و سایر نشست‌ها باطل شدند.',
        ]);
    }

    public function updatePresence(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'presence_status' => [
                'required',
                'string',
                Rule::in((array) config('voicereach.presence_statuses', ['available', 'busy', 'break', 'dnd', 'offline'])),
            ],
        ]);

        $user = $request->user();
        $user->forceFill(['presence_status' => $validated['presence_status']])->save();

        return response()->json([
            'message' => 'وضعیت حضور اپراتور به‌روزرسانی شد.',
            'presence_status' => $user->presence_status,
        ]);
    }

    public function sessions(Request $request): JsonResponse
    {
        $user = $request->user();
        $currentTokenId = $user->currentAccessToken()?->id;

        $tokens = $user->tokens()
            ->orderByDesc('last_used_at')
            ->get()
            ->map(fn (PersonalAccessToken $token): array => [
                'id' => $token->id,
                'name' => $token->name,
                'abilities' => $token->abilities,
                'is_current' => $token->id === $currentTokenId,
                'last_used_at' => $token->last_used_at?->toIso8601String(),
                'created_at' => $token->created_at?->toIso8601String(),
            ]);

        return response()->json(['data' => $tokens]);
    }

    public function revokeSession(Request $request, int $tokenId): JsonResponse
    {
        $deleted = $request->user()->tokens()->where('id', $tokenId)->delete();

        if ($deleted === 0) {
            return response()->json(['message' => 'نشست مورد نظر یافت نشد.'], 404);
        }

        return response()->json(['message' => 'نشست انتخاب‌شده با موفقیت لغو شد.']);
    }
}
