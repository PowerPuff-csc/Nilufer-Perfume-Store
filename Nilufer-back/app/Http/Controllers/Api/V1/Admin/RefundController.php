<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\Refund;

class RefundController extends AdminResourceController
{
    protected function modelClass(): string { return Refund::class; }
    protected function resourceClass(): string { return GenericAdminResource::class; }
}
