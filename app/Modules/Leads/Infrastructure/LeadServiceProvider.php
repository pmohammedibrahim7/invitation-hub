<?php

namespace App\Modules\Leads\Infrastructure;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

final class LeadServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        RateLimiter::for('inquiries', fn (Request $request) => Limit::perMinute(5)->by($request->ip()));
        RateLimiter::for('lead-writes', fn (Request $request) => Limit::perMinute(30)->by($request->user()->getAuthIdentifier()));
    }
}
