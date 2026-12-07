<?php
namespace App\Rules;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
final class GoogleMapsUrl implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (!is_string($value)) { $fail('Use an HTTPS Google Maps link.'); return; }
        $parts = parse_url($value); $host = strtolower($parts['host'] ?? ''); $path = $parts['path'] ?? '';
        $allowed = in_array($host, ['maps.google.com','maps.app.goo.gl'], true) || (in_array($host, ['www.google.com','google.com'], true) && ($path === '/maps' || str_starts_with($path, '/maps/')));
        if (!$allowed || ($parts['scheme'] ?? '') !== 'https' || isset($parts['user']) || isset($parts['pass']) || isset($parts['port'])) $fail('Use an HTTPS Google Maps link.');
    }
}
