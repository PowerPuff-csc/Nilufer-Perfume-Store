<?php

use App\Http\Controllers\Api\V1\Account\AddressController;
use App\Http\Controllers\Api\V1\Account\InvoiceController;
use App\Http\Controllers\Api\V1\Account\OrderController as AccountOrderController;
use App\Http\Controllers\Api\V1\Account\ProfileController;
use App\Http\Controllers\Api\V1\Cart\CartController;
use App\Http\Controllers\Api\V1\Checkout\CheckoutController;
use App\Http\Controllers\Api\V1\Wishlist\WishlistController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:cart')->group(function (): void {
    Route::get('/cart', [CartController::class, 'show']);
    Route::post('/cart/items', [CartController::class, 'addItem']);
    Route::patch('/cart/items/{item}', [CartController::class, 'updateItem']);
    Route::delete('/cart/items/{item}', [CartController::class, 'removeItem']);
});

Route::post('/checkout/quote', [CheckoutController::class, 'quote'])
    ->middleware('throttle:checkout');
Route::post('/orders', [CheckoutController::class, 'placeOrder'])
    ->middleware('throttle:checkout');

Route::middleware(['auth:sanctum', 'active'])->group(function (): void {
    Route::patch('/account/profile', [ProfileController::class, 'update']);
    Route::patch('/account/password', [ProfileController::class, 'updatePassword'])
        ->middleware('throttle:password-reset');
    Route::apiResource('account/addresses', AddressController::class);

    Route::get('/wishlist', [WishlistController::class, 'index']);
    Route::post('/wishlist/{product}', [WishlistController::class, 'store']);
    Route::delete('/wishlist/{product}', [WishlistController::class, 'destroy']);

    Route::get('/account/orders', [AccountOrderController::class, 'index']);
    Route::get('/account/orders/{publicId}', [AccountOrderController::class, 'show']);
    Route::get('/account/orders/{publicId}/invoice', [InvoiceController::class, 'show']);
});
