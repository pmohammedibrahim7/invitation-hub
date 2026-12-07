<?php

namespace App\Modules\Identity\Infrastructure;

use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Fortify\TwoFactorAuthenticatable;

final class User extends Authenticatable
{
    use TwoFactorAuthenticatable;
    use Notifiable;

    protected $fillable = ['name', 'email', 'password'];

    protected $hidden = [
        'password', 'remember_token', 'two_factor_secret', 'two_factor_recovery_codes',
    ];

    protected function casts(): array
    {
        return [
            'active' => 'boolean',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'user_roles');
    }

    public function isStudioOwner(): bool
    {
        return $this->roles()->where('roles.key', 'operator')->exists();
    }

    public function hasPermission(string $key): bool
    {
        return $this->active && $this->roles()
            ->whereHas('permissions', fn ($query) => $query->where('permissions.key', $key))
            ->exists();
    }
}
