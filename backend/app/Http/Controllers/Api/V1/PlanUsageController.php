<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Contact;
use App\Models\ContactFile;
use App\Models\User;
use App\Services\Licensing\LicenseVerifierService;
use App\Services\Licensing\PlanLimitService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class PlanUsageController extends Controller
{
    public function __construct(
        private readonly PlanLimitService $limits,
        private readonly LicenseVerifierService $verifier
    ) {}

    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless(
            $user && ($user->hasRole('owner') || $user->can('settings.manage')),
            403,
            'شما مجوز مشاهده اطلاعات پلن را ندارید.'
        );

        $enforced = (bool) config('voicereach.license.enforce', false);
        $valid = null;
        $payload = null;

        if ($enforced) {
            $publicKey = (string) config('voicereach.license.public_key', '');
            $licenseKey = (string) config('voicereach.license.key', '');
            $domain = config('voicereach.license.domain');
            $check = $this->verifier->verify(
                $licenseKey,
                $publicKey,
                is_string($domain) && $domain !== '' ? $domain : null
            );
            $valid = (bool) $check['valid'];
            $payload = $check['payload'];
        }

        $maxUsers = $this->limits->maxUsers();
        $usedUsers = User::query()->count();
        $tier = is_array($payload) ? (string) ($payload['tier'] ?? 'starter') : 'community';
        $features = is_array($payload) && is_array($payload['features'] ?? null)
            ? array_values(array_map('strval', $payload['features']))
            : (array) config("voicereach.license_features.{$tier}", ['crm', 'appointments', 'billing', 'telephony', 'portal']);

        return response()->json([
            'plan' => [
                'tier' => $tier,
                'license_enforced' => $enforced,
                'license_valid' => $valid,
                'max_users' => $maxUsers,
                'remaining_users' => $maxUsers === null ? null : max(0, $maxUsers - $usedUsers),
                'features' => $features,
            ],
            'usage' => [
                'users' => $usedUsers,
                'branches' => Branch::query()->count(),
                'contacts' => Contact::query()->count(),
                'contact_files' => ContactFile::query()->count(),
                'storage_bytes' => (int) ContactFile::query()->sum('size'),
            ],
        ]);
    }
}
