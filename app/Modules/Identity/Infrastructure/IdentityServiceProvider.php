<?php

namespace App\Modules\Identity\Infrastructure;

use App\Modules\Identity\Http\VerifiedLoginResponse;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Laravel\Fortify\Contracts\TwoFactorLoginResponse;
use Laravel\Fortify\Fortify;

final class IdentityServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(TwoFactorLoginResponse::class, VerifiedLoginResponse::class);
    }

    public function boot(UserRepository $users): void
    {
        $this->commands([ProvisionOperatorCommand::class, ResetOperatorPasswordCommand::class]);
        ResetPassword::createUrlUsing(fn (User $user, string $token): string =>
            rtrim(config('app.url'), '/').route('password.reset', ['token' => $token, 'email' => $user->email], false)
        );

        Fortify::authenticateUsing(function (Request $request) use ($users): ?User {
            $rawEmail=$request->input('email');$password=$request->input('password');
            if(!is_string($rawEmail)||!is_string($password))return null;
            $email = Str::lower(trim($rawEmail));
            $password = $request->input('password');

            if (strlen($email) > 254 || strlen($password) > 72 || str_contains($password, "\0")) {
                return null;
            }

            $user = $users->findActiveByEmail($email);

            if ($user === null || ! Hash::check($password, $user->getAuthPassword())) {
                return null;
            }

            if(Hash::needsRehash($user->getAuthPassword()))$user->forceFill(['password'=>Hash::make($password)])->save();
            return $user;
        });

        RateLimiter::for('csrf-token', fn (Request $request) => $request->user()?->can('access-admin')
            ? Limit::none()
            : Limit::perMinute(60)->by($request->ip()));

        RateLimiter::for('login', fn (Request $request) => [
            Limit::perMinute(20)->by('ip:'.$request->ip()),
            Limit::perMinute(5)->by('email:'.hash('sha256', Str::lower(trim($request->string('email')->toString())))),
        ]);

        RateLimiter::for('two-factor', fn (Request $request) => [
            Limit::perMinute(20)->by('ip:'.$request->ip()),
            Limit::perMinute(5)->by('user:'.($request->session()->get('login.id') ?? $request->ip())),
        ]);

        Gate::define('access-admin', fn (User $user): bool =>
            VerifiedLoginResponse::verified(request(), $user)
            && $user->hasPermission('admin.access')
        );
    }
}
