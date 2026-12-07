<?php

use App\Http\Middleware\AuthenticateCleanupCron;
use App\Modules\Marketing\CleanupCronController;
use Illuminate\Support\Facades\Route;

// Deliberately stateless: bearer authentication replaces session/CSRF for this one server-to-server endpoint.
Route::post('/api/v1/cron/privacy-cleanup', CleanupCronController::class)
    ->middleware(['throttle:12,1', AuthenticateCleanupCron::class])->name('cron.privacy-cleanup');
