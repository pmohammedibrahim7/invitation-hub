<?php

use App\Modules\Leads\Http\LeadController;
use App\Modules\Marketing\BusinessFaviconController;
use App\Modules\Marketing\MarketingController;
use Illuminate\Support\Facades\Route;

Route::get('/favicon.png', [BusinessFaviconController::class, 'show'])->name('site.favicon');

Route::controller(MarketingController::class)->name('site.')->group(function (): void {
    Route::get('/', 'home')->name('home');
    Route::get('/cards','cardCollection')->name('cards');
    Route::get('/cards/{slug}','card')->where('slug','[a-z0-9-]{1,120}')->name('card');
    Route::get('/templates', 'templates')->name('templates');
    Route::get('/templates/{slug}/demo', 'demo')->where('slug', '[a-z0-9-]{1,120}')->name('demo');
    Route::get('/templates/{slug}', 'template')->where('slug', '[a-z0-9-]{1,120}')->name('template');
    Route::get('/categories', 'categories')->name('categories');
    Route::get('/categories/{slug}', 'category')->where('slug', '[a-z0-9-]{1,120}')->name('category');
    Route::get('/contact', 'contact')->name('contact');
    Route::get('/about', 'info')->name('about');
    Route::get('/privacy-policy', 'info')->name('privacy');
    Route::get('/terms-and-conditions', 'info')->name('terms');
    Route::get('/robots.txt', 'robots')->name('robots');
    Route::get('/sitemap', 'sitemapPage')->name('directory');
    Route::get('/sitemap.xml', 'sitemap')->name('sitemap');
});

Route::post('/contact', [LeadController::class, 'inquire'])->middleware('throttle:inquiries')->name('site.inquiry');
