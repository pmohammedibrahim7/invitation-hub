<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(web: __DIR__.'/../routes/web.php', commands: __DIR__.'/../routes/console.php', health: '/up', then: fn () => \Illuminate\Support\Facades\Route::group([], base_path('routes/cron.php')))
    ->withCommands([
        \App\Console\CreateBackup::class,
        \App\Modules\Media\Infrastructure\PruneMediaCommand::class,
    ])
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->prepend(\App\Http\Middleware\SecurityHeaders::class);
        $middleware->append(\App\Http\Middleware\RequestSafety::class);
        $middleware->append(\App\Http\Middleware\PrivateAdminHeaders::class);
        $middleware->redirectGuestsTo(fn () => route('login'));
        $middleware->redirectUsersTo(fn () => route('admin.dashboard'));
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->dontFlash(['current_password','password','password_confirmation','code','recovery_code','token','_token']);
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request, Throwable $exception) => $request->is('api/*') || $request->expectsJson()
        );
        $exceptions->respond(function (\Symfony\Component\HttpFoundation\Response $response) {
            $admin = config('fortify.prefix');
            if (request()->is('invite', 'invite/*', $admin, $admin.'/*', 'api/*')) {
                $response->headers->set('X-Robots-Tag', 'noindex');
                $response->headers->set('Cache-Control', 'private, no-store');
            }

            return $response;
        });
    })
    ->create();
