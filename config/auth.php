<?php

return [
    'defaults' => ['guard' => 'web'],
    'guards' => ['web' => ['driver' => 'session', 'provider' => 'users']],
    'providers' => [
        'users' => [
            'driver' => 'eloquent',
            'model' => App\Modules\Identity\Infrastructure\User::class,
        ],
    ],
    'passwords' => [
        'users' => ['provider' => 'users', 'table' => 'password_reset_tokens', 'expire' => 30, 'throttle' => 60],
    ],
    'password_timeout' => 900,
];
