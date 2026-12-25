<?php
namespace App\Modules\Catalog;
final class Price
{
    public static function amount(?string $value): ?float
    {
        if (! preg_match('/\A(?:₹|INR|Rs\.?)?\s*(\d+(?:,\d+)*(?:\.\d{1,2})?)\z/iu', trim($value ?? ''), $matches)) {
            return null;
        }

        return (float) str_replace(',', '', $matches[1]);
    }

    public static function defaultListPrice(?float $finalPrice): ?int
    {
        return match ($finalPrice) {
            349.0 => 999,
            399.0 => 1099,
            449.0 => 1199,
            999.0 => 1999,
            default => null,
        };
    }

    public static function display(?string $value): string
    {
        $value = trim($value ?? '');
        if ($value === '') return 'Price on request';
        $value = preg_replace('/\b(?:INR|Rs\.?)\s*(?=\d)/i', '₹', $value);
        return str_contains($value, '₹') ? $value : preg_replace('/(?=\d)/', '₹', $value, 1);
    }
}
