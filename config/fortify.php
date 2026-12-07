<?php

use Laravel\Fortify\Features;

$prefix = env('ADMIN_PATH', 'admin');
if (! is_string($prefix) || ! preg_match('/\A[a-z][a-z0-9-]{0,62}\z/', $prefix)
    || in_array($prefix, ['about', 'api', 'build', 'cards', 'categories', 'contact', 'images', 'invite', 'privacy-policy', 'sitemap', 'storage', 'template-art', 'templates', 'terms-and-conditions', 'up'], true)) {
    throw new InvalidArgumentException('ADMIN_PATH must be a single lowercase URL segment that does not overlap a public route.');
}

return [
    'guard' => 'web',
    'username' => 'email',
    'lowercase_usernames' => true,
    'home' => '/api/v1/session',
    'prefix' => $prefix,
    'middleware' => ['web', 'auth.session', 'throttle:60,1', App\Modules\Identity\Http\ProtectFactorManagement::class],
    'views' => false,
    'limiters' => ['login' => 'login', 'two-factor' => 'two-factor'],
    'features' => [
        Features::twoFactorAuthentication(['confirm' => true, 'confirmPassword' => true]),
    ],
];
