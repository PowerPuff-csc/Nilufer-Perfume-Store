<?php

use App\Http\Controllers\Api\V1\Webhooks\StripeWebhookController;
use App\Http\Controllers\Api\V1\Webhooks\WhishWebhookController;
use Illuminate\Support\Facades\Route;

Route::post('/webhooks/stripe', StripeWebhookController::class);
Route::post('/webhooks/whish/success', [WhishWebhookController::class, 'success']);
Route::post('/webhooks/whish/failure', [WhishWebhookController::class, 'failure']);
