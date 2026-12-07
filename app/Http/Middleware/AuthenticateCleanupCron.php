<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

final class AuthenticateCleanupCron
{
    public function handle(Request $request, Closure $next)
    {
        if (app()->isProduction() && !$request->isSecure()) return response()->json(['message'=>'HTTPS is required.'], 403);
        $hash=config('privacy.cron_token_hash');
        if (!is_string($hash) || !preg_match('/\A[a-f0-9]{64}\z/', $hash)) return response()->json(['message'=>'Cleanup cron authentication is not configured.'],503);
        $token=$request->bearerToken();
        if (!is_string($token) || !preg_match('/\A[a-f0-9]{64}\z/', $token) || !hash_equals($hash,hash('sha256',$token))) return response()->json(['message'=>'Invalid cleanup credentials.'],401);
        return $next($request);
    }
}
