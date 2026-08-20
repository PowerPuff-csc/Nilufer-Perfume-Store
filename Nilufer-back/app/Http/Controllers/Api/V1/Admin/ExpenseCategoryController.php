<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\ExpenseCategory;

class ExpenseCategoryController extends AdminResourceController
{
    protected function modelClass(): string { return ExpenseCategory::class; }
    protected function resourceClass(): string { return GenericAdminResource::class; }
    protected function searchableColumns(): array { return ['name']; }
    protected function storeRules(): array
    {
        return ['name' => ['required', 'string', 'max:255'], 'is_active' => ['sometimes', 'boolean']];
    }
}
