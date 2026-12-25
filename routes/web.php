<?php

use App\Modules\Identity\Http\SessionController;
use App\Modules\Identity\Http\PasswordRecoveryController;
use App\Modules\Identity\Infrastructure\User;
use App\Modules\Identity\Http\AccessController;
use App\Modules\Leads\Http\LeadController;
use App\Modules\Invitations\Http\PublicInvitationController;
use App\Modules\Media\Http\MediaDeliveryController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

require __DIR__.'/marketing.php';
Route::get('/llms.txt', [\App\Modules\Marketing\PrivacyController::class, 'llms']);
Route::get('/api/v1/privacy/preferences', [\App\Modules\Marketing\PrivacyController::class, 'status'])->middleware('throttle:120,1');
Route::put('/api/v1/privacy/preferences', [\App\Modules\Marketing\PrivacyController::class, 'consent'])->middleware('throttle:30,1');
Route::post('/api/v1/privacy/visit', [\App\Modules\Marketing\PrivacyController::class, 'visit'])->middleware('throttle:120,1');
Route::post('/api/v1/privacy/requests', [\App\Modules\Marketing\PrivacyController::class, 'request'])->middleware('throttle:5,60');


$adminPath = config('fortify.prefix');
Route::prefix($adminPath)->group(function (): void {
    Route::get('/login', function (Request $request) {
        if ($request->expectsJson()) {
            return response()->json(['message' => 'Authentication required.'], 401);
        }

        if ($request->user()?->can('access-admin')) {
            return redirect()->route('admin.dashboard');
        }

        $localOperatorEmail = null;
        if (app()->isLocal()
            && in_array($request->server('REMOTE_ADDR'), ['127.0.0.1', '::1'], true)
            && in_array($request->getHost(), ['127.0.0.1', 'localhost', '::1', '[::1]'], true)) {
            $operators = User::query()->where('active', true)->limit(2)->get();
            if ($operators->count() === 1 && $operators->first()->hasPermission('admin.access')) {
                $localOperatorEmail = $operators->first()->email;
            }
        }

        return response()->view('admin', compact('localOperatorEmail'))->header('Cache-Control', 'private, no-store');
    })
        ->middleware('auth.session')
        ->name('login');

    Route::controller(PasswordRecoveryController::class)->group(function (): void {
        Route::get('/forgot-password', 'requestForm')->name('password.request');
        Route::post('/forgot-password', 'send')->middleware('throttle:5,1,password-recovery:');
        Route::get('/reset-password/{token}', 'resetForm')->where('token', '[a-f0-9]{64}')->name('password.reset');
        Route::post('/reset-password/{token}', 'reset')->where('token', '[a-f0-9]{64}')
            ->middleware('throttle:10,1,password-reset:')->name('password.update');
    });

    Route::get('/templates/{template}/preview', [\App\Modules\Catalog\Http\CatalogController::class, 'preview'])->where('template', '[1-9][0-9]{0,17}')->middleware(['auth','auth.session','can:access-admin',\App\Http\Middleware\AdminPermissions::class]);
    Route::get('/templates/{template}/{action?}', fn () => response()->view('admin')->header('Cache-Control','private, no-store'))->where(['template'=>'new|[1-9][0-9]{0,17}','action'=>'edit'])->middleware(['auth','auth.session','can:access-admin',\App\Http\Middleware\AdminPermissions::class]);
    Route::get('/testimonials/{testimonial}/{action?}', fn () => response()->view('admin')->header('Cache-Control','private, no-store'))->where(['testimonial'=>'new|[1-9][0-9]{0,17}','action'=>'edit'])->middleware(['auth','auth.session','can:access-admin',\App\Http\Middleware\AdminPermissions::class]);

    Route::get('/settings/{section}', fn () => response()->view('admin')->header('Cache-Control','private, no-store'))->where('section','business|privacy|maintenance')->middleware(['auth','auth.session','can:access-admin',\App\Http\Middleware\AdminPermissions::class]);

    Route::get('/{page?}', fn () => response()->view('admin')->header('Cache-Control', 'private, no-store'))
        ->where('page', 'analytics|seo|audit|settings|dashboard|users|roles|permissions|leads|templates|invitations|features|media|website|testimonials|categories|cards')
        ->middleware(['auth', 'auth.session', 'can:access-admin',\App\Http\Middleware\AdminPermissions::class])
        ->name('admin.dashboard');
});

Route::get('/api/v1/site-features', fn()=>response()->json(['cardsEnabled'=>\App\Modules\Cards\CardAvailability::enabled()])->header('Cache-Control','private, no-store'))->middleware('throttle:120,1');

Route::get('/api/v1/csrf-token', fn () => response()
    ->json(['data' => ['token' => csrf_token()]])
    ->header('Cache-Control', 'private, no-store'))
    ->middleware('throttle:csrf-token');

Route::get('/api/v1/session', SessionController::class)
    ->middleware(['auth', 'auth.session', 'can:access-admin',\App\Http\Middleware\AdminPermissions::class])
    ->name('api.v1.session');

Route::post('/api/v1/inquiries', [LeadController::class, 'inquire'])->middleware('throttle:inquiries');
Route::prefix('/api/v1/inquiries/{flow}')->where(['flow' => '[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}'])->group(function () {
    Route::post('/contact', [LeadController::class, 'inquire'])->name('inquiries.contact')->middleware('throttle:inquiries')->block();
    Route::patch('/details', [LeadController::class, 'inquiryDetails'])->middleware('throttle:15,1')->block();
});

Route::prefix('rsvp-responses/{publicId}')->where(['publicId' => '[a-f0-9]{32}'])
    ->controller(\App\Modules\Invitations\Http\CustomerResponsesController::class)->group(function () {
        Route::get('/', 'show')->name('customer.rsvp');
        Route::post('/', 'send')->middleware('throttle:5,1');
        Route::get('/verify/{token}', 'verify')->where('token', '[a-f0-9]{64}')->middleware('throttle:20,1')->name('customer.rsvp.verify');
        Route::post('/logout', 'logout')->name('customer.rsvp.logout');
    });

Route::get('/invite/{publicId}', [PublicInvitationController::class, 'show'])
    ->where('publicId', '[a-f0-9]{32}')->name('invitation.show');
Route::post('/invite/{publicId}/rsvp', [PublicInvitationController::class, 'respond'])
    ->where('publicId', '[a-f0-9]{32}')->middleware('throttle:invitation-rsvp')->name('invitation.rsvp');
Route::get('/invite/{publicId}/media/{slot}/{asset}/{variant}', [MediaDeliveryController::class, 'invitation'])
    ->where(['publicId' => '[a-f0-9]{32}', 'slot' => 'couple|gallery|music|video|social',
        'asset' => '[a-f0-9]{32}', 'variant' => 'main|thumb|share|poster'])->name('invitation.media');
Route::get('/template-art/{slug}/{slot}/{asset}/{variant}', [MediaDeliveryController::class, 'template'])
    ->where(['slug' => '[a-z0-9-]+', 'slot' => 'thumbnail|preview', 'asset' => '[a-f0-9]{32}',
        'variant' => 'main|thumb|share'])->name('template.media');
Route::get($adminPath.'/invitations/{invitation}/preview', [PublicInvitationController::class, 'preview'])
    ->where('invitation', '[1-9][0-9]{0,17}')->middleware(['auth', 'auth.session', 'can:access-admin',\App\Http\Middleware\AdminPermissions::class])
    ->name('admin.invitations.preview');

Route::prefix('api/v1/admin')->middleware(['auth', 'auth.session', 'can:access-admin',\App\Http\Middleware\AdminPermissions::class])->group(function (): void {
    Route::controller(\App\Modules\Marketing\TestimonialController::class)->group(function(): void {
        Route::get('testimonials','index');
        Route::get('testimonials/{testimonial}','show')->whereNumber('testimonial');
        Route::post('testimonials','store');
        Route::put('testimonials/{testimonial}','update')->whereNumber('testimonial');
        Route::delete('testimonials/{testimonial}','archive')->whereNumber('testimonial');
        Route::post('testimonials/{testimonial}/restore','restore')->whereNumber('testimonial');
    });
    Route::controller(\App\Modules\Cards\CardController::class)->prefix('cards')->group(function(){
        Route::get('/','index');Route::get('/designs','designs');
        Route::patch('/designs/{design}/status','status')->whereNumber('design');
        Route::delete('/designs/{design}','destroyDesign')->whereNumber('design');
        Route::put('/designs/{design}','design')->whereNumber('design');
        Route::post('/formats','format');Route::put('/formats/{format}','format')->whereNumber('format');
        Route::post('/','store');Route::get('/{card}','show')->whereNumber('card');Route::put('/{card}','update')->whereNumber('card');Route::post('/{card}/export','export')->whereNumber('card');
    });
    Route::get('analytics', [\App\Modules\Marketing\AnalyticsController::class,'show']);
    Route::get('analytics/export', [\App\Modules\Marketing\AnalyticsController::class,'export']);
    Route::get('audit', [\App\Modules\Identity\Http\AuditController::class,'index']);
    Route::get('seo', [\App\Modules\Marketing\SeoSettings::class,'show']);
    Route::put('seo', [\App\Modules\Marketing\SeoSettings::class,'update']);
    Route::get('settings/{section}', [\App\Modules\Marketing\ConfigurationController::class,'show'])->where('section','business|privacy|maintenance');
    Route::put('settings/{section}', [\App\Modules\Marketing\ConfigurationController::class,'update'])->where('section','business|privacy|maintenance');
    Route::get('privacy/metrics', [\App\Modules\Marketing\PrivacyController::class, 'metrics']);
    Route::put('privacy/requests/{id}', [\App\Modules\Marketing\PrivacyController::class, 'updateRequest'])->whereNumber('id');
    Route::get('website', [\App\Modules\Marketing\WebsiteSettings::class, 'show']);
    Route::put('website', [\App\Modules\Marketing\WebsiteSettings::class, 'update']);
    require __DIR__.'/catalog.php';
    require __DIR__.'/invitations.php';
    require __DIR__.'/features.php';
    require __DIR__.'/media.php';
    Route::post('settings/business/logo/{variant?}',[\App\Modules\Marketing\BusinessLogoController::class,'store'])->where('variant','light')->middleware('throttle:10,1');
    Route::delete('settings/business/logo/{variant?}',[\App\Modules\Marketing\BusinessLogoController::class,'destroy'])->where('variant','light')->middleware('throttle:10,1');
    Route::post('settings/business/favicon', [\App\Modules\Marketing\BusinessFaviconController::class, 'store'])->middleware('throttle:10,1');
    Route::delete('settings/business/favicon', [\App\Modules\Marketing\BusinessFaviconController::class, 'destroy'])->middleware('throttle:10,1');
    Route::get('access', [AccessController::class, 'index']);
    Route::get('leads/counts', [LeadController::class, 'counts']);
    Route::get('leads', [LeadController::class, 'index']);
    Route::get('leads/{lead}', [LeadController::class, 'show'])->where('lead', '[1-9][0-9]{0,17}');
    Route::post('leads', [LeadController::class, 'store'])->name('admin.leads.store');
    Route::put('leads/{lead}', [LeadController::class, 'update'])->where('lead', '[1-9][0-9]{0,17}')->name('admin.leads.update');
    Route::patch('leads/{lead}/payment', [LeadController::class, 'updatePayment'])->where('lead', '[1-9][0-9]{0,17}');
    Route::delete('leads/{lead}', [LeadController::class, 'destroy'])->where('lead', '[1-9][0-9]{0,17}');
    Route::middleware('password.confirm')->group(function (): void {
        Route::put('operator', [AccessController::class, 'updateOperator']);
        Route::post('roles', [AccessController::class, 'createRole']);
        Route::put('roles/{role}', [AccessController::class, 'updateRole'])->whereNumber('role');
        Route::delete('roles/{role}', [AccessController::class, 'deleteRole'])->whereNumber('role');
        Route::post('permissions', [AccessController::class, 'createPermission']);
        Route::put('permissions/{permission}', [AccessController::class, 'updatePermission'])->whereNumber('permission');
        Route::delete('permissions/{permission}', [AccessController::class, 'deletePermission'])->whereNumber('permission');
    });
});

