<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class PrivateAdminHeaders
{
    public function handle(Request $request,Closure $next): Response
    {
        $response=$next($request);
        $admin = config('fortify.prefix');
        if($request->is($admin,$admin.'/*','api/*')){
            $response->headers->set('X-Robots-Tag','noindex');
            $response->headers->set('Cache-Control','private, no-store');
        }
        return $response;
    }
}
