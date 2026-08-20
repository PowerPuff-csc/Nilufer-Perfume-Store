<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\Payment;

class PaymentController extends AdminResourceController
{
    protected function modelClass(): string { return Payment::class; }
    protected function resourceClass(): string { return GenericAdminResource::class; }
}
