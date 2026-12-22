<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\RoleEnum;
use App\Enums\UserStatusEnum;
use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Branch;
use App\Models\CompanyProfile;
use App\Models\Integration;
use App\Models\User;
use App\Services\Telephony\Adapters\AsteriskAdapter;
use App\Services\Telephony\Adapters\GenericSipAdapter;
use App\Services\Telephony\Adapters\IssabelAdapter;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

final class SetupController extends Controller
{
    /**
     * Check installation status.
     */
    public function status(): JsonResponse
    {
        $hasCompany = CompanyProfile::exists();
        $hasUser = User::exists();
        $isInstalled = $hasCompany && $hasUser;

        return response()->json([
            'status' => 'success',
            'data' => [
                'is_installed' => $isInstalled,
                'has_company' => $hasCompany,
                'has_user' => $hasUser,
                'app_name' => 'VoiceReach OS',
            ],
        ]);
    }

    /**
     * Resolve the server-side installation token from config or token file.
     */
    private function resolveInstallToken(): ?string
    {
        $configured = (string) config('voicereach.setup.install_token', '');
        if ($configured !== '') {
            return $configured;
        }

        $tokenPath = storage_path('framework/setup.token');
        if (is_file($tokenPath)) {
            $fileToken = trim((string) file_get_contents($tokenPath));

            return $fileToken !== '' ? $fileToken : null;
        }

        return null;
    }

    /**
     * Complete the initial system installation.
     */
    public function install(Request $request): JsonResponse
    {
        if (CompanyProfile::exists() && User::exists()) {
            return response()->json([
                'status' => 'error',
                'message' => 'سیستم قبلاً راه‌اندازی و نصب شده است.',
            ], 410);
        }

        $serverToken = $this->resolveInstallToken();
        if ($serverToken === null) {
            return response()->json([
                'status' => 'error',
                'message' => 'توکن نصب روی سرور تنظیم نشده است. ابتدا دستور voicereachos:setup-token را اجرا کنید.',
            ], 403);
        }

        $validated = $request->validate([
            'install_token' => ['required', 'string', 'max:255'],
            'company_name' => ['required', 'string', 'max:255'],
            'company_phone' => ['required', 'string', 'max:30'],
            'company_address' => ['nullable', 'string', 'max:500'],
            'admin_name' => ['required', 'string', 'max:255'],
            'admin_email' => ['required', 'email', 'max:255'],
            'admin_phone' => ['required', 'string', 'max:20'],
            'admin_password' => ['required', 'string', 'min:12', Password::min(12)->letters()->mixedCase()->numbers()->symbols()],
            'branch_name' => ['nullable', 'string', 'max:100'],
            'branch_code' => ['nullable', 'string', 'max:20'],
            'voip_adapter' => ['nullable', 'string', 'in:asterisk,issabel,generic_sip'],
            'voip_host' => ['nullable', 'string'],
            'voip_port' => ['nullable', 'integer'],
        ]);

        if (! hash_equals($serverToken, (string) $validated['install_token'])) {
            return response()->json([
                'status' => 'error',
                'message' => 'توکن نصب نامعتبر است.',
            ], 403);
        }

        $lock = Cache::lock('voicereach:setup:install', 30);
        if (! $lock->get()) {
            return response()->json([
                'status' => 'error',
                'message' => 'نصب سیستم هم‌اکنون در حال انجام است. لطفاً چند لحظه بعد تلاش کنید.',
            ], 409);
        }

        try {
            return DB::transaction(function () use ($validated, $request) {
                // 1. Ensure Roles & Permissions are seeded
                (new RoleAndPermissionSeeder)->run();

                // 2. Create Company Profile
                $company = CompanyProfile::firstOrCreate([], [
                    'name' => $validated['company_name'],
                    'phone' => $validated['company_phone'],
                    'address' => $validated['company_address'] ?? null,
                    'timezone' => 'Asia/Tehran',
                    'invoice_prefix' => 'VR-',
                    'invoice_counter' => 1000,
                ]);

                // 3. Create Default Central Branch
                $branch = Branch::firstOrCreate(
                    ['code' => $validated['branch_code'] ?? 'MAIN'],
                    [
                        'name' => $validated['branch_name'] ?? 'شعبه مرکزی',
                        'phone' => $validated['company_phone'],
                        'address' => $validated['company_address'] ?? null,
                        'timezone' => 'Asia/Tehran',
                        'is_active' => true,
                    ]
                );

                // 4. Create Super Admin User
                $admin = User::create([
                    'branch_id' => $branch->id,
                    'name' => $validated['admin_name'],
                    'email' => $validated['admin_email'],
                    'phone' => $validated['admin_phone'],
                    'password' => Hash::make($validated['admin_password']),
                    'status' => UserStatusEnum::ACTIVE,
                    'email_verified_at' => now(),
                ]);

                $admin->assignRole(RoleEnum::OWNER->value);
                $branch->update(['manager_id' => $admin->id]);

                // 5. Create VoIP integration if specified
                if (! empty($validated['voip_adapter'])) {
                    $adapterClass = match ($validated['voip_adapter']) {
                        'issabel' => IssabelAdapter::class,
                        'generic_sip' => GenericSipAdapter::class,
                        default => AsteriskAdapter::class,
                    };

                    Integration::updateOrCreate(
                        ['type' => 'voip'],
                        [
                            'name' => 'سامانه ویپ تلفنی',
                            'adapter_class' => $adapterClass,
                            'credentials' => [
                                'host' => $validated['voip_host'] ?? '127.0.0.1',
                                'port' => $validated['voip_port'] ?? 5038,
                                'username' => 'admin',
                                'secret' => Str::random(32),
                            ],
                            'config' => [
                                'active_adapter' => $validated['voip_adapter'],
                            ],
                            'status' => 'active',
                        ]
                    );
                }

                // 6. Audit Log
                AuditLog::create([
                    'user_id' => $admin->id,
                    'event_type' => 'system_install',
                    'model_type' => 'App\Models\CompanyProfile',
                    'model_id' => $company->id,
                    'old_values' => null,
                    'new_values' => ['name' => $company->name, 'admin' => $admin->email],
                    'ip_address' => $request->ip(),
                    'user_agent' => $request->userAgent(),
                    'created_at' => now(),
                ]);

                // 7. Invalidate the installation token after a successful install
                $tokenPath = storage_path('framework/setup.token');
                if (is_file($tokenPath)) {
                    @unlink($tokenPath);
                }

                return response()->json([
                    'status' => 'success',
                    'message' => 'سامانه VoiceReach OS با موفقیت نصب و پیکربندی شد. لطفاً وارد حساب مدیر شوید.',
                    'data' => [
                        'user' => $admin,
                        'company' => $company,
                        'branch' => $branch,
                    ],
                ], 201);
            });
        } finally {
            $lock->release();
        }
    }
}
