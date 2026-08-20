<?php

use App\Http\Controllers\Api\V1\Auth\CustomerAuthController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function (): void {
    Route::post('/register', [CustomerAuthController::class, 'register'])
        ->middleware('throttle:customer-register');
    Route::post('/login', [CustomerAuthController::class, 'login'])
        ->middleware('throttle:customer-login');
    Route::post('/forgot-password', [CustomerAuthController::class, 'forgotPassword'])
        ->middleware('throttle:password-reset');
    Route::post('/reset-password', [CustomerAuthController::class, 'resetPassword'])
        ->middleware('throttle:password-reset');
    Route::post('/logout', [CustomerAuthController::class, 'logout'])
        ->middleware(['auth:sanctum', 'active']);
    Route::get('/me', [CustomerAuthController::class, 'me'])
        ->middleware(['auth:sanctum', 'active']);
});
