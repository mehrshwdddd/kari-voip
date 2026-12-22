<?php

namespace App\Services\CRM;

use App\Models\Contact;
use App\Models\LoyaltyTransaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class LoyaltyService
{
    public function award(
        Contact $contact,
        int $points,
        string $reason,
        ?int $userId = null,
        ?string $referenceType = null,
        ?int $referenceId = null
    ): LoyaltyTransaction {
        if ($points <= 0 || $points > 1000000) {
            throw ValidationException::withMessages([
                'points' => ['تعداد امتیاز نامعتبر است.'],
            ]);
        }

        return DB::transaction(function () use ($contact, $points, $reason, $userId, $referenceType, $referenceId): LoyaltyTransaction {
            $locked = Contact::whereKey($contact->id)->lockForUpdate()->firstOrFail();
            $locked->increment('loyalty_points', $points);

            return LoyaltyTransaction::create([
                'contact_id' => $locked->id,
                'points' => $points,
                'type' => 'earn',
                'reason' => $reason,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'created_by' => $userId,
            ]);
        });
    }

    public function redeem(
        Contact $contact,
        int $points,
        string $reason,
        ?int $userId = null
    ): LoyaltyTransaction {
        if ($points <= 0) {
            throw ValidationException::withMessages([
                'points' => ['تعداد امتیاز نامعتبر است.'],
            ]);
        }

        return DB::transaction(function () use ($contact, $points, $reason, $userId): LoyaltyTransaction {
            $locked = Contact::whereKey($contact->id)->lockForUpdate()->firstOrFail();

            if ((int) $locked->loyalty_points < $points) {
                throw ValidationException::withMessages([
                    'points' => ['موجودی امتیاز مشتری برای این درخواست کافی نیست.'],
                ]);
            }

            $locked->decrement('loyalty_points', $points);

            return LoyaltyTransaction::create([
                'contact_id' => $locked->id,
                'points' => $points,
                'type' => 'redeem',
                'reason' => $reason,
                'created_by' => $userId,
            ]);
        });
    }
}
