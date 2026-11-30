<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Normalizes Arabic characters (ي -> ی, ك -> ک) and Persian/Arabic digits (۰-۹, ٠-٩ -> 0-9)
 * across all incoming API string inputs so search, validation, and phone/national_id matching
 * are 100% consistent.
 */
final class NormalizePersianInput
{
    private const SKIP_KEYS = ['password', 'password_confirmation', 'current_password', 'secret', 'token', 'license_key'];

    private const DIGIT_NORMALIZE_KEYS = [
        'phone', 'phone_primary', 'phone_secondary', 'mobile', 'national_id',
        'sheba', 'card_number', 'code', 'otp', 'amount', 'unit_price',
        'quantity', 'tax_percent', 'discount_percent', 'discount_amount',
        'voip_extension', 'postal_code', 'caller_number', 'callee_number',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $input = $request->all();
        if (! empty($input)) {
            $request->merge($this->normalizeArray($input));
        }

        return $next($request);
    }

    /**
     * @param  array<string|int, mixed>  $data
     * @return array<string|int, mixed>
     */
    private function normalizeArray(array $data): array
    {
        foreach ($data as $key => $value) {
            if (is_string($key) && in_array($key, self::SKIP_KEYS, true)) {
                continue;
            }

            if (is_array($value)) {
                $data[$key] = $this->normalizeArray($value);
            } elseif (is_string($value)) {
                $normalizeDigits = is_string($key) && in_array($key, self::DIGIT_NORMALIZE_KEYS, true);
                $data[$key] = self::normalizeString($value, $normalizeDigits);
            }
        }

        return $data;
    }

    public static function normalizeString(string $value, bool $normalizeDigits = true): string
    {
        $arabicToPersianChars = ['ي' => 'ی', 'ك' => 'ک', 'ة' => 'ه', 'ؤ' => 'و', 'إ' => 'ا', 'أ' => 'ا'];
        $normalized = strtr($value, $arabicToPersianChars);

        if ($normalizeDigits) {
            $persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
            $arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
            $asciiDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

            $normalized = str_replace($persianDigits, $asciiDigits, $normalized);
            $normalized = str_replace($arabicDigits, $asciiDigits, $normalized);
        }

        return $normalized;
    }
}
