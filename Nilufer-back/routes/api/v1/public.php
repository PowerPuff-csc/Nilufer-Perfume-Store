<?php

use App\Http\Controllers\Api\V1\Public\CatalogueController;
use App\Http\Controllers\Api\V1\Public\SearchController;
use Illuminate\Support\Facades\Route;

Route::get('/categories', [CatalogueController::class, 'categories']);
Route::get('/collections', [CatalogueController::class, 'collections']);
Route::get('/products', [CatalogueController::class, 'products']);
Route::get('/products/featured', [CatalogueController::class, 'featuredProducts']);
Route::get('/products/{slug}', [CatalogueController::class, 'showProduct']);
Route::get('/search', SearchController::class)
    ->middleware('throttle:search');
Route::get('/viral-perfumes', [App\Http\Controllers\Api\V1\Public\ViralPerfumeController::class, 'index']);
Route::get('/viral-perfumes/{slug}', [App\Http\Controllers\Api\V1\Public\ViralPerfumeController::class, 'show']);

Route::post('/track-order', [App\Http\Controllers\Api\V1\Public\OrderTrackingController::class, 'track'])
    ->middleware('throttle:order-tracking');

Route::post('/contact', [App\Http\Controllers\Api\V1\Public\ContactController::class, 'store'])
    ->middleware('throttle:contact');

Route::post('/scent-quiz', [App\Http\Controllers\Api\V1\Public\ScentQuizController::class, 'store'])
    ->middleware('throttle:contact');

Route::post('/custom-fragrances', [App\Http\Controllers\Api\V1\Public\CustomFragranceController::class, 'store'])
    ->middleware('throttle:custom-fragrance');

Route::get('/settings/public', [App\Http\Controllers\Api\V1\Public\SiteSettingsController::class, 'publicSettings']);
