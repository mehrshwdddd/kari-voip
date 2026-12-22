<?php

namespace App\Services\Licensing;

use Carbon\Carbon;

final class LicenseVerifierService
{
    /**
     * Generate a seller Ed25519 keypair (base64-encoded public & secret keys).
     *
     * @return array{public_key: string, secret_key: string}
     */
    public static function generateKeyPair(): array
    {
        $keypair = sodium_crypto_sign_keypair();

        return [
            'public_key' => base64_encode(sodium_crypto_sign_publickey($keypair)),
            'secret_key' => base64_encode(sodium_crypto_sign_secretkey($keypair)),
        ];
    }

    /**
     * Sign a commercial license payload offline using the seller's Ed25519 private key.
     *
     * @param  array<string, mixed>  $payload
     */
    public static function signPayload(array $payload, string $base64SecretKey): string
    {
        $json = (string) json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        $sig = sodium_crypto_sign_detached($json, base64_decode($base64SecretKey, true));

        return rtrim(strtr(base64_encode($json), '+/', '-_'), '=')
            .'.'
            .rtrim(strtr(base64_encode($sig), '+/', '-_'), '=');
    }

    /**
     * Verify an offline Ed25519 license token against public key, expiry, and optional domain binding.
     *
     * @return array{valid: bool, reason: ?string, payload: ?array<string, mixed>}
     */
    public function verify(string $licenseToken, string $base64PublicKey, ?string $currentDomain = null): array
    {
        $parts = explode('.', trim($licenseToken));
        if (count($parts) !== 2) {
            return ['valid' => false, 'reason' => 'فرمت کلید لایسنس نامعتبر است.', 'payload' => null];
        }

        $json = base64_decode(strtr($parts[0], '-_', '+/'), true);
        $sig = base64_decode(strtr($parts[1], '-_', '+/'), true);
        $publicKey = base64_decode($base64PublicKey, true);

        if ($json === false || $sig === false || $publicKey === false
            || strlen($publicKey) !== SODIUM_CRYPTO_SIGN_PUBLICKEYBYTES
            || strlen($sig) !== SODIUM_CRYPTO_SIGN_BYTES) {
            return ['valid' => false, 'reason' => 'امضای دیجیتال لایسنس خراب یا نامعتبر است.', 'payload' => null];
        }

        if (! sodium_crypto_sign_verify_detached($sig, $json, $publicKey)) {
            return ['valid' => false, 'reason' => 'امضای Ed25519 لایسنس تأیید نشد (دستکاری شده).', 'payload' => null];
        }

        /** @var array<string, mixed>|null $payload */
        $payload = json_decode($json, true);
        if (! is_array($payload)) {
            return ['valid' => false, 'reason' => 'محتوای لایسنس قابل خواندن نیست.', 'payload' => null];
        }

        if (! empty($payload['expires_at']) && Carbon::parse((string) $payload['expires_at'])->isPast()) {
            return ['valid' => false, 'reason' => 'اعتبار زمانی لایسنس به پایان رسیده است.', 'payload' => $payload];
        }

        if ($currentDomain !== null && ! empty($payload['domain']) && strtolower((string) $payload['domain']) !== strtolower($currentDomain)) {
            return ['valid' => false, 'reason' => 'این لایسنس برای دامنه دیگری صادر شده است.', 'payload' => $payload];
        }

        return ['valid' => true, 'reason' => null, 'payload' => $payload];
    }

    /**
     * Check whether a verified license payload entitles the installation to a commercial feature.
     *
     * @param  array<string, mixed>|null  $payload
     */
    public function hasFeature(?array $payload, string $feature): bool
    {
        if (! is_array($payload)) {
            return false;
        }

        if (isset($payload['features']) && is_array($payload['features'])) {
            return in_array('*', $payload['features'], true) || in_array($feature, $payload['features'], true);
        }

        $tier = strtolower((string) ($payload['tier'] ?? 'starter'));
        $tierFeatures = (array) config("voicereach.license_features.{$tier}", []);

        return in_array($feature, $tierFeatures, true);
    }

    /**
     * Return maximum concurrent/registered agents allowed by the license payload.
     *
     * @param  array<string, mixed>|null  $payload
     */
    public function maxAgents(?array $payload): int
    {
        if (! is_array($payload)) {
            return 5;
        }

        return max(1, (int) ($payload['max_agents'] ?? 10));
    }
}
