<?php

namespace App\Modules\Catalog\Infrastructure;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

final class CatalogServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        RateLimiter::for('catalog-writes', fn (Request $request) => Limit::perMinute(30)->by($request->user()->getAuthIdentifier()));
    }
}
