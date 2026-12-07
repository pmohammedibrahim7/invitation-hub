<?php

namespace App\Modules\Identity\Application;

use App\Modules\Identity\Infrastructure\Permission;
use App\Modules\Identity\Infrastructure\Role;
use App\Modules\Identity\Infrastructure\UserRepository;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use LogicException;

final readonly class ProvisionOperator
{
    public function __construct(private UserRepository $users) {}

    public function handle(OperatorDetails $details): void
    {
        try {
            DB::transaction(function () use ($details): void {
                $role = Role::query()->create(['key' => 'operator', 'name' => 'Operator']);
                $permission = Permission::query()->firstOrCreate(['key'=>'admin.access'],[
                    'name' => 'Access administration',
                ]);
                $role->permissions()->attach($permission);
                $this->users->createOperator($details)->roles()->attach($role);
                \App\Modules\Identity\PermissionCatalog::install();
            });
        } catch (UniqueConstraintViolationException $exception) {
            throw new LogicException('The operator or its access records already exist.', previous: $exception);
        }
    }
}
