<?php

use App\Modules\Features\FeatureController;
use Illuminate\Support\Facades\Route;

Route::controller(FeatureController::class)->group(function (): void {
    Route::get('features', 'global');
    Route::get('templates/{template}/features', 'template')->where('template', '[1-9][0-9]{0,17}');
    Route::get('invitations/{invitation}/features', 'invitation')->where('invitation', '[1-9][0-9]{0,17}');
    Route::put('features/{feature}', 'setGlobal');
    Route::put('templates/{template}/features/{feature}', 'setTemplate')->where('template', '[1-9][0-9]{0,17}');
    Route::put('invitations/{invitation}/features/{feature}', 'setInvitation')->where('invitation', '[1-9][0-9]{0,17}');
});
