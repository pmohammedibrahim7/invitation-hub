<?php

namespace App\Modules\Identity\Application;

final readonly class OperatorDetails
{
    public function __construct(
        public string $name,
        public string $email,
        #[\SensitiveParameter] public string $password,
    ) {}
}
