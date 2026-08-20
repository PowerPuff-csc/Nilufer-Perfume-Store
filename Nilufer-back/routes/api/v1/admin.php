<?php

use App\Http\Controllers\Api\V1\Admin\Auth\AdminAuthController;
use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Admin\ReportController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')->group(function (): void {
    Route::prefix('auth')->group(function (): void {
        Route::post('/login', [AdminAuthController::class, 'login'])
            ->middleware('throttle:admin-login');
        Route::post('/logout', [AdminAuthController::class, 'logout'])
            ->middleware(['auth:sanctum', 'active', 'staff']);
        Route::post('/logout-all', [AdminAuthController::class, 'logoutAll'])
            ->middleware(['auth:sanctum', 'active', 'staff']);
        Route::get('/me', [AdminAuthController::class, 'me'])
            ->middleware(['auth:sanctum', 'active', 'staff']);
    });

    Route::middleware(['auth:sanctum', 'active', 'staff'])->group(function (): void {
        Route::get('/dashboard', DashboardController::class)
            ->middleware('permission:reports.view');

        Route::prefix('reports')->middleware('permission:reports.view')->group(function (): void {
            Route::get('/sales', [ReportController::class, 'sales']);
            Route::get('/purchases', [ReportController::class, 'purchases']);
            Route::get('/expenses', [ReportController::class, 'expenses']);
            Route::get('/gross-profit', [ReportController::class, 'grossProfit']);
            Route::get('/net-profit', [ReportController::class, 'netProfit']);
            Route::get('/inventory-valuation', [ReportController::class, 'inventoryValuation']);
            Route::get('/low-stock', [ReportController::class, 'lowStock']);
            Route::get('/stock-movements', [ReportController::class, 'stockMovements']);
        });

        require __DIR__.'/admin/resources.php';
    });
});
