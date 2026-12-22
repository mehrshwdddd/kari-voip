<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Middleware\AccountLockoutMiddleware;
use App\Jobs\SendSmsJob;
use App\Models\AuditLog;
use App\Models\LoginAttempt;
use App\Models\User;
use App\Models\UserSession;
use App\Services\Auth\TotpService;
use App\Services\ModuleSettingsManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

final class AuthController extends Controller
{
    private const OTP_MAX_ATTEMPTS = 5;

    private const TWO_FACTOR_MAX_ATTEMPTS = 5;

    public function __construct(
        private readonly TotpService $totp,
        private readonly ModuleSettingsManager $settings
    ) {}

    /**
     * Password login.
     */
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $identifier = strtolower(trim($validated['email']));
        $user = User::where('email', $identifier)
            ->orWhere('phone', $identifier)
            ->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            LoginAttempt::create([
                'identifier' => $identifier,
                'ip_address' => $request->ip(),
                'successful' => false,
            ]);

            AccountLockoutMiddleware::recordFailure($identifier, $request->ip());

            throw ValidationException::withMessages([
                'email' => ['اطلاعات ورود نادرست است یا کاربری با این مشخصات یافت نشد.'],
            ]);
        }

        if ($user->status->value !== 'active') {
            throw ValidationException::withMessages([
                'email' => ['حساب کاربری شما غیرفعال یا معلق شده است. لطفاً با مدیر سیستم تماس بگیرید.'],
            ]);
        }

        return $this->respondAfterPrimaryAuth($user, $request);
    }

    /**
     * Request OTP for phone login.
     */
    public function requestOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'phone' => ['required', 'string', 'regex:/^09[0-9]{9}$/'],
        ]);

        $otpConfig = $this->settings->get('otp');
        if (empty($otpConfig['login_enabled'])) {
            return response()->json([
                'success' => false,
                'message' => 'ورود با کد یکبار مصرف در حال حاضر غیرفعال است.',
            ], 403);
        }

        $phone = $validated['phone'];
        $user = User::where('phone', $phone)->first();

        if (! $user) {
            throw ValidationException::withMessages([
                'phone' => ['کاربری با این شماره موبایل در سامانه ثبت نشده است.'],
            ]);
        }

        if ($user->status->value !== 'active') {
            throw ValidationException::withMessages([
                'phone' => ['حساب کاربری شما فعال نمی‌باشد.'],
            ]);
        }

        // Generate 5-digit OTP
        $otp = (string) random_int(10000, 99999);
        $ttl = max(30, min(600, (int) ($otpConfig['otp_ttl_seconds'] ?? 120)));
        Cache::put("otp_login_{$phone}", $otp, now()->addSeconds($ttl));
        Cache::forget("otp_login_attempts_{$phone}");

        $isDevEnvironment = app()->environment(['local', 'testing']);
        $devDebug = $isDevEnvironment && ! empty($otpConfig['dev_debug_enabled']);
        $devSkipSms = $devDebug && ! empty($otpConfig['dev_skip_sms']);

        if ($devSkipSms) {
            Log::info('OTP login code (development mode, SMS skipped)', [
                'phone' => $phone,
                'code' => $otp,
            ]);
        } else {
            SendSmsJob::dispatch(
                recipientPhone: $phone,
                body: "کد ورود شما به VoiceReach OS: {$otp}",
                contactId: null,
                branchId: $user->branch_id,
                userId: $user->id,
                context: 'login_otp'
            );
        }

        $response = [
            'success' => true,
            'message' => $devSkipSms
                ? 'کد تایید در حالت توسعه ساخته شد و در پاسخ/لاگ نمایش داده می‌شود.'
                : 'کد تایید به شماره موبایل شما پیامک شد.',
            'expires_in' => $ttl,
        ];

        // Expose OTP only in local/testing environments when enabled in settings (never in production/staging)
        if ($devDebug) {
            $response['debug_otp'] = $otp;
        }

        return response()->json($response);
    }

    /**
     * Verify OTP and login.
     */
    public function verifyOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'phone' => ['required', 'string', 'regex:/^09[0-9]{9}$/'],
            'code' => ['required', 'string', 'size:5'],
        ]);

        if (empty($this->settings->get('otp')['login_enabled'])) {
            return response()->json([
                'success' => false,
                'message' => 'ورود با کد یکبار مصرف در حال حاضر غیرفعال است.',
            ], 403);
        }

        $phone = $validated['phone'];
        $cachedOtp = Cache::get("otp_login_{$phone}");

        if (! $cachedOtp || ! hash_equals((string) $cachedOtp, $validated['code'])) {
            $attempts = (int) Cache::increment("otp_login_attempts_{$phone}");
            if ($attempts >= self::OTP_MAX_ATTEMPTS) {
                Cache::forget("otp_login_{$phone}");
                Cache::forget("otp_login_attempts_{$phone}");
            }

            throw ValidationException::withMessages([
                'code' => ['کد تایید اشتباه است یا منقضی شده است.'],
            ]);
        }

        Cache::forget("otp_login_{$phone}");
        Cache::forget("otp_login_attempts_{$phone}");

        $user = User::where('phone', $phone)->firstOrFail();

        if ($user->status->value !== 'active') {
            throw ValidationException::withMessages([
                'phone' => ['حساب کاربری شما فعال نمی‌باشد.'],
            ]);
        }

        return $this->respondAfterPrimaryAuth($user, $request);
    }

    /**
     * Verify 2FA during login (TOTP code or single-use recovery code).
     */
    public function verify2fa(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'two_factor_token' => ['required', 'string'],
            'code' => ['required', 'string', 'max:32'],
        ]);

        $token = $validated['two_factor_token'];
        $userId = Cache::get("2fa_login_{$token}");
        if (! $userId) {
            throw ValidationException::withMessages([
                'code' => ['درخواست ورود دو مرحله‌ای منقضی شده است. لطفاً دوباره وارد شوید.'],
            ]);
        }

        $user = User::findOrFail($userId);

        if ($user->status->value !== 'active') {
            Cache::forget("2fa_login_{$token}");

            throw ValidationException::withMessages([
                'code' => ['حساب کاربری شما فعال نمی‌باشد.'],
            ]);
        }

        $code = preg_replace('/\s+/', '', $validated['code']) ?? '';
        $secret = (string) ($user->two_factor_secret ?? '');
        $valid = $secret !== '' && $this->totp->verify($secret, $code);

        if (! $valid) {
            $recoveryCodes = is_array($user->two_factor_recovery_codes) ? $user->two_factor_recovery_codes : [];
            foreach ($recoveryCodes as $index => $recoveryCode) {
                if (hash_equals((string) $recoveryCode, $code)) {
                    unset($recoveryCodes[$index]);
                    $user->forceFill(['two_factor_recovery_codes' => array_values($recoveryCodes)])->save();
                    $valid = true;
                    break;
                }
            }
        }

        if (! $valid) {
            $attempts = (int) Cache::increment("2fa_attempts_{$token}");
            if ($attempts >= self::TWO_FACTOR_MAX_ATTEMPTS) {
                Cache::forget("2fa_login_{$token}");
                Cache::forget("2fa_attempts_{$token}");
            }

            // Record lockout attempt using user's email as identifier
            try {
                $lockedUser = User::findOrFail($userId);
                AccountLockoutMiddleware::recordFailure(
                    (string) $lockedUser->email,
                    (string) $request->ip()
                );
            } catch (\Throwable) {
                // Do not break 2FA flow on lockout recording failure
            }

            throw ValidationException::withMessages([
                'code' => ['کد دو مرحله‌ای نامعتبر است.'],
            ]);
        }

        Cache::forget("2fa_login_{$token}");
        Cache::forget("2fa_attempts_{$token}");

        return $this->issueTokenResponse($user, $request);
    }

    /**
     * Get authenticated user profile.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load(['branch', 'roles', 'permissions']);

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'avatar' => $user->avatar,
                'status' => $user->status,
                'branch' => $user->branch ? [
                    'id' => $user->branch->id,
                    'name' => $user->branch->name,
                    'code' => $user->branch->code,
                ] : null,
                'roles' => $user->roles->pluck('name'),
                'permissions' => $user->getAllPermissions()->pluck('name'),
                'is_2fa_enabled' => ! empty($user->two_factor_confirmed_at),
            ],
        ]);
    }

    /**
     * Update own profile.
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'regex:/^09[0-9]{9}$/', "unique:users,phone,{$user->id}"],
            'password' => ['sometimes', 'nullable', 'string', 'min:12', Password::min(12)->letters()->mixedCase()->numbers()->symbols()],
        ]);

        if (! empty($validated['name'])) {
            $user->name = $validated['name'];
        }

        if (array_key_exists('phone', $validated)) {
            $user->phone = $validated['phone'];
        }

        $passwordChanged = ! empty($validated['password']);

        if ($passwordChanged) {
            $user->password = Hash::make($validated['password']);
        }

        $user->save();

        if ($passwordChanged) {
            $this->revokeOtherSessions($request, $user);
        }

        return response()->json([
            'success' => true,
            'message' => 'پروفایل با موفقیت به‌روزرسانی شد.',
            'user' => $user,
        ]);
    }

    /**
     * Start 2FA enrollment: generate secret and recovery codes, but do NOT confirm yet.
     */
    public function enable2fa(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->two_factor_confirmed_at) {
            return response()->json([
                'success' => false,
                'message' => 'احراز هویت دو مرحله‌ای از قبل فعال است.',
            ], 422);
        }

        $secret = $this->totp->generateSecret();
        $recoveryCodes = [];
        for ($i = 0; $i < 8; $i++) {
            $recoveryCodes[] = Str::random(10);
        }

        $user->forceFill([
            'two_factor_secret' => $secret,
            'two_factor_recovery_codes' => $recoveryCodes,
            'two_factor_confirmed_at' => null,
        ])->save();

        return response()->json([
            'success' => true,
            'secret' => $secret,
            'otpauth_uri' => $this->totp->provisioningUri($secret, (string) $user->email),
            'recovery_codes' => $recoveryCodes,
            'confirmed' => false,
            'message' => 'کلید دو مرحله‌ای ساخته شد. کد ۶ رقمی برنامه احراز هویت را برای تایید وارد کنید.',
        ]);
    }

    /**
     * Confirm 2FA enrollment by verifying a real TOTP code from the authenticator app.
     */
    public function confirm2fa(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:10'],
        ]);

        $user = $request->user();
        $secret = (string) ($user->two_factor_secret ?? '');

        if ($secret === '' || $user->two_factor_confirmed_at) {
            return response()->json([
                'success' => false,
                'message' => 'درخواست فعال‌سازی دو مرحله‌ای معتبر نیست.',
            ], 422);
        }

        $code = preg_replace('/\s+/', '', $validated['code']) ?? '';

        if (! $this->totp->verify($secret, $code)) {
            throw ValidationException::withMessages([
                'code' => ['کد دو مرحله‌ای نامعتبر است.'],
            ]);
        }

        $user->forceFill(['two_factor_confirmed_at' => now()])->save();

        return response()->json([
            'success' => true,
            'message' => 'احراز هویت دو مرحله‌ای با موفقیت فعال شد.',
        ]);
    }

    /**
     * Logout and revoke tokens.
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user) {
            $currentToken = $request->user()->currentAccessToken();
            if ($currentToken) {
                UserSession::where('user_id', $user->id)
                    ->where('token_hash', hash('sha256', (string) (explode('|', (string) $request->bearerToken(), 2)[1] ?? '')))
                    ->update(['revoked_at' => now()]);
                $currentToken->delete();
            }

            AuditLog::create([
                'user_id' => $user->id,
                'event_type' => 'auth:logout',
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'created_at' => now(),
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'خروج با موفقیت انجام شد.',
        ]);
    }

    /**
     * Logout from all devices: revoke every personal access token and session.
     */
    public function logoutAll(Request $request): JsonResponse
    {
        $user = $request->user();

        $user->tokens()->delete();
        UserSession::where('user_id', $user->id)
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now(), 'expires_at' => now()]);

        AuditLog::create([
            'user_id' => $user->id,
            'event_type' => 'auth:logout_all',
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'created_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'از تمام دستگاه‌ها خارج شدید.',
        ]);
    }

    /**
     * Revoke all tokens/sessions except the current request token.
     */
    public function revokeOtherSessions(Request $request, User $user): int
    {
        $currentTokenId = $user->currentAccessToken()?->id;

        $deleted = $user->tokens()
            ->when($currentTokenId, fn ($q) => $q->where('id', '!=', $currentTokenId))
            ->delete();

        UserSession::where('user_id', $user->id)
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now()]);

        return $deleted;
    }

    /**
     * If 2FA is confirmed, return a temporary token; otherwise issue the access token.
     */
    private function respondAfterPrimaryAuth(User $user, Request $request): JsonResponse
    {
        if ($user->two_factor_confirmed_at) {
            $tempToken = Str::random(64);
            Cache::put("2fa_login_{$tempToken}", $user->id, now()->addMinutes(5));
            Cache::forget("2fa_attempts_{$tempToken}");

            return response()->json([
                'requires_2fa' => true,
                'two_factor_token' => $tempToken,
                'message' => 'لطفاً کد تایید دو مرحله‌ای را وارد نمایید.',
            ]);
        }

        return $this->issueTokenResponse($user, $request);
    }

    /**
     * Common method to issue token and record user session.
     */
    private function issueTokenResponse(User $user, Request $request): JsonResponse
    {
        $expirationMinutes = max(5, (int) config('sanctum.expiration', 1440));
        $token = $user->createToken('vro_token', ['*'], now()->addMinutes($expirationMinutes))->plainTextToken;
        $plainPart = explode('|', $token, 2)[1] ?? $token;

        $user->update([
            'last_login_at' => now(),
            'last_login_ip' => $request->ip(),
        ]);

        LoginAttempt::create([
            'identifier' => $user->email,
            'ip_address' => $request->ip(),
            'successful' => true,
        ]);

        AccountLockoutMiddleware::clear($user->email, $request->ip());

        UserSession::create([
            'user_id' => $user->id,
            'token_hash' => hash('sha256', $plainPart),
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'last_activity_at' => now(),
            'expires_at' => now()->addMinutes($expirationMinutes),
        ]);

        AuditLog::create([
            'user_id' => $user->id,
            'event_type' => 'auth:login',
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'created_at' => now(),
        ]);

        $user->load(['branch', 'roles', 'permissions']);

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'avatar' => $user->avatar,
                'status' => $user->status,
                'branch' => $user->branch ? [
                    'id' => $user->branch->id,
                    'name' => $user->branch->name,
                    'code' => $user->branch->code,
                ] : null,
                'roles' => $user->roles->pluck('name'),
                'permissions' => $user->getAllPermissions()->pluck('name'),
            ],
            'message' => 'ورود با موفقیت انجام شد.',
        ]);
    }
}
