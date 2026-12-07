<?php

namespace App\Modules\Invitations\Infrastructure;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

final class InvitationServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        RateLimiter::for('invitation-writes', fn (Request $request) => Limit::perMinute(30)->by($request->user()->getAuthIdentifier()));
        RateLimiter::for('invitation-rsvp', fn (Request $request) => [
            Limit::perMinute(15)->by('ip:'.$request->ip()),
            Limit::perMinute(5)->by('invitation:'.$request->route('publicId').':'.$request->ip()),
        ]);
    }
}
