<?php

namespace App\Services\Billing;

/**
 * Exact integer arithmetic helper for monetary amounts.
 * Values are stored in "minor units" (1/100 of the invoice currency unit) so
 * no float drift can happen during invoice, discount, tax or payment maths.
 */
final class Money
{
    public static function toMinor(int|float|string|null $value): int
    {
        if ($value === null || $value === '') {
            return 0;
        }

        if (is_int($value)) {
            return $value * 100;
        }

        $str = is_float($value) ? number_format($value, 2, '.', '') : trim($value);
        $str = str_replace([',', ' ', '٬', '،'], '', $str);

        $negative = str_starts_with($str, '-');
        if ($negative || str_starts_with($str, '+')) {
            $str = substr($str, 1);
        }

        $parts = explode('.', $str, 2);
        $whole = preg_replace('/[^0-9]/', '', $parts[0] ?? '') ?: '0';
        $frac = preg_replace('/[^0-9]/', '', $parts[1] ?? '');
        $frac = substr(str_pad($frac, 2, '0'), 0, 2);

        $minor = ((int) $whole) * 100 + (int) $frac;

        return $negative ? -$minor : $minor;
    }

    public static function format(int $minor): string
    {
        $sign = $minor < 0 ? '-' : '';
        $abs = abs($minor);

        return sprintf('%s%d.%02d', $sign, intdiv($abs, 100), $abs % 100);
    }

    public static function toFloat(int $minor): float
    {
        return round($minor / 100, 2);
    }

    /**
     * Convert a percentage (e.g. 9.5%) to basis points (950 = 9.50%).
     */
    public static function basisPoints(int|float|string|null $percent): int
    {
        return max(0, min(10000, self::toMinor($percent)));
    }
}
