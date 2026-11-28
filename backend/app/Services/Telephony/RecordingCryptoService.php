<?php

namespace App\Services\Telephony;

use RuntimeException;

final class RecordingCryptoService
{
    private const CIPHER = 'aes-256-gcm';

    /**
     * Encrypt raw audio recording bytes with AES-256-GCM (authenticated encryption-at-rest).
     */
    public function encrypt(string $plaintext): string
    {
        $iv = random_bytes(12);
        $tag = '';
        $ciphertext = openssl_encrypt($plaintext, self::CIPHER, $this->key(), OPENSSL_RAW_DATA, $iv, $tag);

        if ($ciphertext === false) {
            throw new RuntimeException('Failed to encrypt call recording.');
        }

        // Format: "VRENC1" (6 bytes) + IV (12 bytes) + GCM Tag (16 bytes) + Ciphertext
        return 'VRENC1'.$iv.$tag.$ciphertext;
    }

    /**
     * Decrypt recording bytes; transparently returns plaintext for legacy unencrypted files.
     */
    public function decrypt(string $payload): string
    {
        if (! str_starts_with($payload, 'VRENC1') || strlen($payload) < 34) {
            return $payload;
        }

        $iv = substr($payload, 6, 12);
        $tag = substr($payload, 18, 16);
        $ciphertext = substr($payload, 34);

        $plaintext = openssl_decrypt($ciphertext, self::CIPHER, $this->key(), OPENSSL_RAW_DATA, $iv, $tag);

        if ($plaintext === false) {
            throw new RuntimeException('Call recording decryption failed or file was tampered with.');
        }

        return $plaintext;
    }

    private function key(): string
    {
        $appKey = (string) config('app.key', 'voicereachos-fallback-key');

        return hash('sha256', $appKey, true);
    }
}
