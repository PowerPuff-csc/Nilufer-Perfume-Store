<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\InventoryItem;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InventoryItemController extends AdminResourceController
{
    protected function modelClass(): string
    {
        return InventoryItem::class;
    }

    protected function resourceClass(): string
    {
        return GenericAdminResource::class;
    }

    protected function searchableColumns(): array
    {
        return ['sku', 'name'];
    }

    public function index(Request $request): JsonResponse
    {
        $query = InventoryItem::query()
            ->with(['unit:id,code,name', 'stockBalances.warehouse:id,code,name'])
            ->withSum('stockBalances as on_hand_quantity', 'quantity')
            ->orderByDesc('id');

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();

            $query->where(function ($builder) use ($search): void {
                $builder
                    ->where('sku', 'like', "%{$search}%")
                    ->orWhere('name', 'like', "%{$search}%");
            });
        }

        $paginator = $query->paginate((int) $request->input('per_page', 25));

        return ApiResponse::paginated($paginator, GenericAdminResource::class);
    }

    public function show(string $id): JsonResponse
    {
        $item = InventoryItem::query()
            ->with(['unit', 'stockBalances.warehouse', 'productVariant'])
            ->where('public_id', $id)
            ->firstOrFail();

        return ApiResponse::success(new GenericAdminResource($item));
    }

    protected function storeRules(): array
    {
        return [
            'sku' => ['required', 'string', 'max:100', 'unique:inventory_items,sku'],
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', 'in:finished_perfume,ingredient,bottle,packaging'],
            'unit_id' => ['required', 'exists:units,id'],
            'minimum_stock' => ['sometimes', 'numeric', 'min:0'],
            'product_variant_id' => ['nullable', 'exists:product_variants,id'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    protected function updateRules(): array
    {
        return [
            'sku' => ['sometimes', 'string', 'max:100'],
            'name' => ['sometimes', 'string', 'max:255'],
            'type' => ['sometimes', 'in:finished_perfume,ingredient,bottle,packaging'],
            'unit_id' => ['sometimes', 'exists:units,id'],
            'minimum_stock' => ['sometimes', 'numeric', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
