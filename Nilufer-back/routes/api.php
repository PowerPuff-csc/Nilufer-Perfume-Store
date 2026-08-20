<?php

use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/ping', App\Http\Controllers\Api\V1\PingController::class);
    Route::get('/sitemap.xml', App\Http\Controllers\SitemapController::class);

    require __DIR__.'/api/v1/public.php';
    require __DIR__.'/api/v1/auth.php';
    require __DIR__.'/api/v1/account.php';
    require __DIR__.'/api/v1/admin.php';
});
