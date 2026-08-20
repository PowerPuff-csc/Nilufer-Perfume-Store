<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\ProductionBatch;
use App\Services\ProductionService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductionBatchController extends AdminResourceController
{
    public function __construct(private ProductionService $production) {}

    protected function modelClass(): string
    {
        return ProductionBatch::class;
    }

    protected function resourceClass(): string
    {
        return GenericAdminResource::class;
    }

    public function index(Request $request): JsonResponse
    {
        $query = ProductionBatch::query()
            ->with(['recipe.productVariant', 'warehouse', 'consumptions'])
            ->orderByDesc('id');

        return ApiResponse::paginated(
            $query->paginate((int) $request->input('per_page', 25)),
            GenericAdminResource::class
        );
    }

    public function show(string $id): JsonResponse
    {
        $batch = ProductionBatch::query()
            ->with(['recipe.items.inventoryItem', 'warehouse', 'consumptions.inventoryItem'])
            ->where('public_id', $id)
            ->firstOrFail();

        return ApiResponse::success(new GenericAdminResource($batch));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'recipe_id' => ['required', 'string', 'exists:recipes,public_id'],
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'planned_quantity' => ['required', 'numeric', 'gt:0'],
            'actual_quantity' => ['nullable', 'numeric', 'gt:0'],
            'notes' => ['nullable', 'string'],
        ]);

        $batch = $this->production->createBatch($data, $request->user());

        return ApiResponse::success(new GenericAdminResource($batch), 'Production batch created.', 201);
    }

    public function complete(Request $request, ProductionBatch $productionBatch): JsonResponse
    {
        $batch = $this->production->complete($productionBatch, $request->user());

        return ApiResponse::success(new GenericAdminResource($batch), 'Production batch completed.');
    }
}
