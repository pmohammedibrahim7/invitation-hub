<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Vite;
use Symfony\Component\HttpFoundation\Response;

final class SecurityHeaders
{
    public function handle(Request $request,Closure $next): Response
    {
        Vite::useCspNonce();
        if(app()->isProduction()){
            config(['app.debug'=>false,'session.secure'=>true,'session.http_only'=>true,'session.same_site'=>'lax','session.encrypt'=>true]);
        }
        $response=$next($request);
        $response->headers->set('X-Content-Type-Options','nosniff');
        $response->headers->set('X-Frame-Options','SAMEORIGIN');
        $response->headers->set('Referrer-Policy','no-referrer');
        $response->headers->set('Permissions-Policy','camera=(), microphone=(), geolocation=(), payment=()');
        $response->headers->set('Cross-Origin-Resource-Policy','same-origin');
        if($request->isSecure()&&app()->isProduction())$response->headers->set('Strict-Transport-Security','max-age=31536000');
        // Development keeps Vite's localhost HMR transport available.
        if(!app()->isLocal()||!is_file(public_path('hot'))){
            $nonce=Vite::cspNonce();
            $response->headers->set('Content-Security-Policy',"default-src 'self'; script-src 'self' 'nonce-{$nonce}' https://connect.facebook.net; script-src-attr 'none'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' blob:; connect-src 'self' https://www.facebook.com https://graph.facebook.com; frame-src 'self' https://maps.google.com https://www.google.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'");
        }
        return $response;
    }
}
