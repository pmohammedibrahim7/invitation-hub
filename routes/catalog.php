<?php

use App\Modules\Catalog\Http\CatalogController;
use Illuminate\Support\Facades\Route;

Route::controller(CatalogController::class)->group(function (): void {
    Route::get('categories', 'categories');
    Route::get('templates', 'index');
    Route::get('templates/counts', 'counts');
    Route::get('templates/choices', 'choices');
    Route::get('templates/categories', 'templateCategories');
    Route::get('templates/renderers', 'renderers');
    Route::get('templates/{template}', 'show')->where('template', '[1-9][0-9]{0,17}');
    Route::get('templates/{template}/versions', 'versions')->where('template', '[1-9][0-9]{0,17}');

    Route::post('categories', 'createCategory');
    Route::put('categories/{category}', 'updateCategory')->where('category', '[1-9][0-9]{0,17}');
    Route::post('templates', 'createTemplate');
    Route::patch('templates/{template}/status','status')->whereNumber('template');
    Route::delete('templates/{template}','destroyTemplate')->whereNumber('template');
    Route::put('templates/{template}', 'updateTemplate')->where('template', '[1-9][0-9]{0,17}');
    Route::post('templates/{template}/versions', 'publish')->where('template', '[1-9][0-9]{0,17}');
});
