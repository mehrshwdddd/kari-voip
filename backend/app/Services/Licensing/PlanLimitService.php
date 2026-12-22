<?php

namespace App\Services\Licensing;

use App\Models\User;
use Illuminate\Validation\ValidationException;

final class PlanLimitService
{
    public function __construct(
        private readonly LicenseVerifierService $verifier
    ) {}

    /**
     * Resolve the effective maximum number of users for this installation.
     * Returns null when no enforced limit exists (unlimited/community mode).
     */
    public function maxUsers(): ?int
    {
        if (config('voicereach.license.enforce', false)) {
            $publicKey = (string) config('voicereach.license.public_key', '');
            $licenseKey = (string) config('voicereach.license.key', '');
            $domain = config('voicereach.license.domain');

            $check = $this->verifier->verify(
                $licenseKey,
                $publicKey,
                is_string($domain) && $domain !== '' ? $domain : null
            );

            if (! $check['valid']) {
                return 0;
            }

            return $this->verifier->maxAgents($check['payload']);
        }

        $configured = config('voicereach.plan.max_users');

        return is_numeric($configured) && (int) $configured > 0 ? (int) $configured : null;
    }

    public function assertCanAddUser(): void
    {
        $limit = $this->maxUsers();
        if ($limit === null) {
            return;
        }

        $current = User::query()->count();
        if ($current >= $limit) {
            throw ValidationException::withMessages([
                'plan' => ["سقف کاربران مجاز پلن/لایسنس ({$limit} کاربر) تکمیل شده است."],
            ]);
        }
    }
}
