<?php

namespace App\Modules\Identity\Http;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class ProtectFactorManagement
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user !== null && $request->is(config('fortify.prefix').'/user/*')) {
            abort_unless($user->active, 403);
            abort_if(
                $user->two_factor_confirmed_at !== null && ! VerifiedLoginResponse::verified($request, $user),
                403
            );
        }

        $response = $next($request);
        $response->headers->set('Cache-Control', 'private, no-store');

        return $response;
    }
}
