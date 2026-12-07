<?php

use App\Modules\Media\Http\MediaAdminController;
use App\Modules\Media\Http\MediaDeliveryController;
use Illuminate\Support\Facades\Route;

Route::get('media', [MediaAdminController::class, 'index']);
Route::get('media/{asset}', [MediaAdminController::class, 'show'])->where('asset','[a-f0-9]{32}');
Route::get('media/{asset}/{variant}', [MediaDeliveryController::class, 'admin'])
    ->where(['asset' => '[a-f0-9]{32}', 'variant' => 'main|thumb|share|poster'])->name('admin.media.show');
Route::get('invitations/{invitation}/media', [MediaAdminController::class, 'invitation'])->where('invitation', '[1-9][0-9]{0,17}');
Route::get('templates/{template}/media', [MediaAdminController::class, 'template'])->where('template', '[1-9][0-9]{0,17}');

Route::controller(MediaAdminController::class)->group(function (): void {
    Route::post('media', 'upload');
    Route::post('media/{asset}/retry', 'retry')->where('asset', '[a-f0-9]{32}');
    Route::delete('media/{asset}', 'destroy')->where('asset', '[a-f0-9]{32}');
    Route::put('invitations/{invitation}/media/{slot}', 'replaceInvitation')
        ->where(['invitation' => '[1-9][0-9]{0,17}', 'slot' => 'couple|gallery|music|video|social']);
    Route::put('templates/{template}/media/{slot}', 'replaceTemplate')
        ->where(['template' => '[1-9][0-9]{0,17}', 'slot' => 'thumbnail|preview']);
});
