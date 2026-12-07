<?php

namespace App\Modules\Identity\Http;

use App\Modules\Identity\Infrastructure\User;
use Illuminate\Http\Request;
use Laravel\Fortify\Http\Responses\TwoFactorLoginResponse;

final class VerifiedLoginResponse extends TwoFactorLoginResponse
{
    private const KEY = 'identity.verified_factor';

    public function toResponse($request)
    {
        $request->session()->put(self::KEY, hash('sha256', $request->user()->two_factor_secret));

        return parent::toResponse($request);
    }

    public static function verified(Request $request, User $user): bool
    {
        return $request->hasSession()
            && $user->two_factor_confirmed_at !== null
            && filled($user->two_factor_secret)
            && hash_equals(hash('sha256', $user->two_factor_secret), (string) $request->session()->get(self::KEY));
    }
}
