<?php
namespace App\Modules\Catalog;
final class Price
{
    public static function display(?string $value): string
    {
        $value = trim($value ?? '');
        if ($value === '') return 'Price on request';
        $value = preg_replace('/\b(?:INR|Rs\.?)\s*(?=\d)/i', '₹', $value);
        return str_contains($value, '₹') ? $value : preg_replace('/(?=\d)/', '₹', $value, 1);
    }
}
