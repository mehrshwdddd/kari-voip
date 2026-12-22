<?php

namespace App\Observers;

use App\Models\Contact;
use Illuminate\Support\Facades\Crypt;

/**
 * ContactObserver — ensures PII columns are always populated in their
 * encrypted counterpart columns (national_id_encrypted, phone_primary_encrypted).
 *
 * Uses model events (saving) to catch ALL write paths including:
 *   Contact::create(), Contact::update(), Contact::fill() + save(), bulk update
 *
 * The accessors on Contact model provide transparent decryption on read.
 */
final class ContactObserver
{
    public function saving(Contact $contact): void
    {
        $this->syncEncryptedField($contact, 'national_id', 'national_id_encrypted');
        $this->syncEncryptedField($contact, 'phone_primary', 'phone_primary_encrypted');
    }

    /**
     * If the plain column has a value but the encrypted column doesn't,
     * encrypt it now. If the encrypted column has a value but the plain doesn't,
     * the accessor will decrypt it on read.
     */
    private function syncEncryptedField(Contact $contact, string $plainColumn, string $encryptedColumn): void
    {
        $attributes = $contact->getAttributes();
        $plainValue = $attributes[$plainColumn] ?? null;

        if ($plainValue !== null && $plainValue !== '' && $plainValue !== '0') {
            $encryptedValue = $attributes[$encryptedColumn] ?? null;

            // If already encrypted and matches, skip (idempotent)
            if ($encryptedValue !== null && $encryptedValue !== '') {
                try {
                    $decrypted = Crypt::decryptString($encryptedValue);
                    if (hash_equals((string) $decrypted, (string) $plainValue)) {
                        return; // already in sync
                    }
                } catch (\Throwable) {
                    // Fall through and re-encrypt
                }
            }

            $contact->setAttribute($encryptedColumn, Crypt::encryptString((string) $plainValue));
        }
    }
}
