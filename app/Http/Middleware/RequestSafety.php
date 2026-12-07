<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class RequestSafety
{
    public function handle(Request $request,Closure $next): Response
    {
        $path=$request->path();
        // Also protects PHP-served deployment metadata; the web server must deny these statically.
        if(preg_match('~(?:^|/)(?:\.[^/]+|composer\.(?:json|lock)|package(?:-lock)?\.json|vite\.config\.[^/]+)(?:/|$)|\.map$~i',$path))abort(404);
        if(!in_array($request->method(),['GET','HEAD','OPTIONS'],true)){
            $origin=$request->header('Origin');
            if(is_string($origin)&&$origin!==$request->getSchemeAndHttpHost())abort(403,'Cross-origin requests are not allowed.');
            if($request->header('Sec-Fetch-Site')==='cross-site')abort(403,'Cross-site requests are not allowed.');
            // Uploads have independent MIME, per-kind byte and decode limits.
            $limit=1048576;
            if($request->is('api/v1/admin/media'))$limit=50*1024*1024;
            elseif(preg_match('~\Aapi/v1/admin/(?:invitations(?:/[1-9][0-9]*)?|leads/[1-9][0-9]*/convert)\z~',$path))$limit=42*1024*1024;
            elseif($path==='api/v1/admin/settings/business/logo')$limit=3*1024*1024;
            elseif($path==='api/v1/admin/settings/business/favicon')$limit=2*1024*1024;
            if((int)$request->header('Content-Length',0)>$limit)abort(413,'Request too large.');
        }
        return $next($request);
    }
}
