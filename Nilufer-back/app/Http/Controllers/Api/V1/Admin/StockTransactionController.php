<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\StockDirection;
use App\Enums\StockTransactionType;
use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\InventoryItem;
use App\Models\StockBalance;
use App\Models\StockTransaction;
use App\Models\User;
use App\Services\InventoryService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StockTransactionController extends AdminResourceController
{
    public function __construct(private InventoryService $inventory) {}

    protected function modelClass(): string
    {
        return StockTransaction::class;
    }

    protected function resourceClass(): string
    {
        return GenericAdminResource::class;
    }

    public function index(Request $request): JsonResponse
    {
        $query = StockTransaction::query()
            ->with('lines')
            ->orderByDesc('id');

        return ApiResponse::paginated(
            $query->paginate((int) $request->input('per_page', 25)),
            GenericAdminResource::class
        );
    }

    public function stockIn(Request $request): JsonResponse
    {
        return $this->adjust($request, StockDirection::In, 'Stock added successfully.');
    }

    public function stockOut(Request $request): JsonResponse
    {
        return $this->adjust($request, StockDirection::Out, 'Stock deducted successfully.');
    }

    public function transfer(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'inventory_item_id' => ['required', 'string', 'exists:inventory_items,public_id'],
            'from_warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'to_warehouse_id' => ['required', 'integer', 'exists:warehouses,id', 'different:from_warehouse_id'],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $inventoryItem = InventoryItem::query()
            ->where('public_id', $validated['inventory_item_id'])
            ->firstOrFail();

        $balance = StockBalance::query()
            ->where('inventory_item_id', $inventoryItem->id)
            ->where('warehouse_id', $validated['from_warehouse_id'])
            ->first();

        $unitCost = (float) ($balance->average_unit_cost ?? 0);

        /** @var User $actor */
        $actor = $request->user();

        $transaction = $this->inventory->postTransaction(
            StockTransactionType::Transfer,
            [
                [
                    'inventory_item_id' => $inventoryItem->id,
                    'warehouse_id' => $validated['from_warehouse_id'],
                    'direction' => StockDirection::Out,
                    'quantity' => (string) $validated['quantity'],
                    'unit_cost' => number_format($unitCost, 4, '.', ''),
                ],
                [
                    'inventory_item_id' => $inventoryItem->id,
                    'warehouse_id' => $validated['to_warehouse_id'],
                    'direction' => StockDirection::In,
                    'quantity' => (string) $validated['quantity'],
                    'unit_cost' => number_format($unitCost, 4, '.', ''),
                ],
            ],
            $actor,
            reason: $validated['reason'] ?? 'Warehouse transfer'
        );

        return ApiResponse::success(
            new GenericAdminResource($transaction),
            'Stock transferred successfully.',
            201
        );
    }

    public function void(Request $request, StockTransaction $stockTransaction): JsonResponse
    {
        $transaction = $this->inventory->voidTransaction(
            $stockTransaction,
            $request->user(),
            $request->input('reason')
        );

        return ApiResponse::success(
            new GenericAdminResource($transaction),
            'Stock transaction voided.'
        );
    }

    private function adjust(Request $request, StockDirection $direction, string $message): JsonResponse
    {
        $validated = $request->validate([
            'inventory_item_id' => ['required', 'string', 'exists:inventory_items,public_id'],
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'unit_cost' => ['nullable', 'numeric', 'min:0'],
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $inventoryItem = InventoryItem::query()
            ->where('public_id', $validated['inventory_item_id'])
            ->firstOrFail();

        $unitCost = $validated['unit_cost'] ?? 0;
        if ($direction === StockDirection::Out && $unitCost == 0) {
            $balance = StockBalance::query()
                ->where('inventory_item_id', $inventoryItem->id)
                ->where('warehouse_id', $validated['warehouse_id'])
                ->first();
            $unitCost = (float) ($balance->average_unit_cost ?? 0);
        }

        /** @var User $actor */
        $actor = $request->user();

        $transaction = $this->inventory->postTransaction(
            StockTransactionType::Adjustment,
            [[
                'inventory_item_id' => $inventoryItem->id,
                'warehouse_id' => $validated['warehouse_id'],
                'direction' => $direction,
                'quantity' => (string) $validated['quantity'],
                'unit_cost' => (string) $unitCost,
            ]],
            $actor,
            reason: $validated['reason'] ?? ($direction === StockDirection::In ? 'Opening stock' : 'Stock adjustment')
        );

        return ApiResponse::success(
            new GenericAdminResource($transaction),
            $message,
            201
        );
    }
}
