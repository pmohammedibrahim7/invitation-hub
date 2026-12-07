<?php

namespace App\Modules\Identity\Http;

use App\Modules\Identity\Infrastructure\Permission;
use App\Modules\Identity\Infrastructure\Role;
use App\Modules\Identity\Infrastructure\User;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

final class AccessController
{
    public function index(Request $request): JsonResponse
    {
        $operator = $request->user();

        return response()->json(['data' => [
            'branding'=>['name'=>\App\Modules\Marketing\WebsiteSettings::profile()['business_name'],'logo_url'=>\App\Modules\Marketing\SiteDesign::values()['navigation_logo']],
            'can_manage_access' => $operator->isStudioOwner() && $operator->hasPermission('access.manage'),
            'cards_enabled'=>\App\Modules\Cards\CardAvailability::enabled(),
            'effective_permissions'=>$operator->roles()->with('permissions')->get()->flatMap(fn($role)=>$role->permissions->pluck('key'))->unique()->values(),
            'system_permissions'=>array_keys(\App\Modules\Identity\PermissionCatalog::definitions()),
            'operator' => [
                'id' => $operator->id,
                'name' => $operator->name,
                'email' => $operator->email,
                'role_ids' => $operator->roles()->pluck('roles.id'),
            ],
            'roles' => !$operator->hasPermission('access.view') ? [] : Role::query()->select(['id', 'key', 'name'])
                ->with('permissions:id')->orderBy('name')->orderBy('id')->get()
                ->map(fn (Role $role) => [
                    'id' => $role->id,
                    'key' => $role->key,
                    'name' => $role->name,
                    'permission_ids' => $role->permissions->modelKeys(),
                ]),
            'permissions' => !$operator->hasPermission('access.view') ? [] : Permission::query()->orderBy('name')->orderBy('id')->get(['id', 'key', 'name']),
        ]])->header('Cache-Control', 'private, no-store');
    }

    public function updateOperator(Request $request): Response
    {
        return $this->write($request, function (User $operator) use ($request): void {
            if (is_string($request->input('email'))) {
                $request->merge(['email' => Str::lower(trim($request->input('email')))]);
            }

            $data = $request->validate([
                'name' => ['required', 'string', 'max:255'],
                'email' => ['required', 'string', 'email', 'max:254', Rule::unique('users')->ignore($operator)],
                'role_ids' => ['present', 'array', 'list', 'max:100'],
                'role_ids.*' => ['integer', 'distinct', Rule::exists('roles', 'id')],
            ]);

            $operator->update(['name' => $data['name'], 'email' => $data['email']]);
            $operatorRole = Role::query()->where('key', 'operator')->firstOrFail();
            $operator->roles()->sync([...$data['role_ids'], $operatorRole->id]);
        });
    }

    public function createRole(Request $request): Response
    {
        return $this->write($request, function () use ($request): void {
            $data = $this->validateRole($request);
            $role = Role::query()->create(['key' => $data['key'], 'name' => $data['name']]);
            $role->permissions()->sync($data['permission_ids']);
        });
    }

    public function updateRole(Request $request, int $role): Response
    {
        return $this->write($request, function () use ($request, $role): void {
            $record = Role::query()->findOrFail($role);
            abort_if($record->key === 'operator', 409, 'The built-in operator role is protected.');
            $data = $this->validateRole($request, $record);
            $record->update(['name' => $data['name']]);
            $record->permissions()->sync($data['permission_ids']);
        });
    }

    public function deleteRole(Request $request, int $role): Response
    {
        return $this->write($request, function () use ($role): void {
            $record = Role::query()->findOrFail($role);
            abort_if($record->key === 'operator', 409, 'The built-in operator role is protected.');
            abort_if(DB::table('user_roles')->where('role_id', $role)->exists(), 409, 'Remove the role from the operator before deleting it.');
            $record->delete();
        });
    }

    public function createPermission(Request $request): Response
    {
        return $this->write($request, function () use ($request): void {
            Permission::query()->create($request->validate([
                'key' => ['required', 'string', 'max:100', 'regex:/\A[a-z][a-z0-9._-]*\z/', Rule::unique('permissions')],
                'name' => ['required', 'string', 'max:255'],
            ]));
        });
    }

    public function updatePermission(Request $request, int $permission): Response
    {
        return $this->write($request, function () use ($request, $permission): void {
            $record = Permission::query()->findOrFail($permission);
            abort_if(array_key_exists($record->key, \App\Modules\Identity\PermissionCatalog::definitions()), 409, 'The built-in administration permission is protected.');
            $record->update($request->validate(['name' => ['required', 'string', 'max:255']]));
        });
    }

    public function deletePermission(Request $request, int $permission): Response
    {
        return $this->write($request, function () use ($permission): void {
            $record = Permission::query()->findOrFail($permission);
            abort_if(array_key_exists($record->key, \App\Modules\Identity\PermissionCatalog::definitions()), 409, 'The built-in administration permission is protected.');
            abort_if(DB::table('role_permissions')->where('permission_id', $permission)->exists(), 409, 'Remove the permission from its roles before deleting it.');
            $record->delete();
        });
    }

    private function validateRole(Request $request, ?Role $record = null): array
    {
        return $request->validate([
            'key' => $record === null
                ? ['required', 'string', 'max:100', 'regex:/\A[a-z][a-z0-9._-]*\z/', Rule::unique('roles')]
                : ['prohibited'],
            'name' => ['required', 'string', 'max:255'],
            'permission_ids' => ['present', 'array', 'list', 'max:200'],
            'permission_ids.*' => ['integer', 'distinct', Rule::exists('permissions', 'id')],
        ]);
    }

    private function write(Request $request, Closure $operation): Response
    {
        DB::transaction(function () use ($request, $operation): void {
            $operator = User::query()->lockForUpdate()->findOrFail($request->user()->getKey());
            abort_unless($operator->isStudioOwner() && $operator->hasPermission('access.manage'), 403, 'Only the studio owner can manage access.');
            $operation($operator);
        });

        return response()->noContent();
    }
}
