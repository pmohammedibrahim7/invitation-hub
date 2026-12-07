<?php

namespace App\Modules\Identity\Infrastructure;

use App\Modules\Identity\Application\OperatorDetails;

final class UserRepository
{
    public function findActiveByEmail(string $email): ?User
    {
        return User::query()->where('email', $email)->where('active', true)->first();
    }

    public function createOperator(OperatorDetails $details): User
    {
        return User::query()->create([
            'name' => $details->name,
            'email' => $details->email,
            'password' => $details->password,
        ]);
    }
}
