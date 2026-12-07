<?php

use App\Modules\Invitations\Http\InvitationAdminController;
use Illuminate\Support\Facades\Route;

Route::controller(InvitationAdminController::class)->group(function (): void {
    Route::get('invitations', 'index');
    Route::get('invitations/counts', 'counts');
    Route::get('invitations/choices', 'choices');
    Route::get('invitations/section-types', 'sectionTypes');
    Route::get('invitations/{invitation}', 'show')->where('invitation', '[1-9][0-9]{0,17}');
    Route::get('invitations/{invitation}/responses', 'responses')->where('invitation', '[1-9][0-9]{0,17}');

    Route::delete('invitations/{invitation}','destroy')->whereNumber('invitation')->middleware('throttle:30,1');
    Route::post('invitations', 'store');
    Route::put('invitations/{invitation}', 'update')->where('invitation', '[1-9][0-9]{0,17}')->name('admin.invitations.update');
    Route::put('invitations/{invitation}/sections', 'updateSections')->where('invitation', '[1-9][0-9]{0,17}');
    Route::put('invitations/{invitation}/state', 'state')->where('invitation', '[1-9][0-9]{0,17}');
    Route::post('invitations/{invitation}/duplicate', 'duplicate')->where('invitation', '[1-9][0-9]{0,17}');
    Route::post('leads/{lead}/invitations', 'convert')->where('lead', '[1-9][0-9]{0,17}')->name('admin.leads.invitations.store');
    Route::post('leads/{lead}/convert', 'convert')->where('lead', '[1-9][0-9]{0,17}');
});
