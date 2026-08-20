<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\PurchaseReceipt;
use App\Services\PurchaseReceiptService;
use App\Services\PurchaseService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PurchaseReceiptController extends AdminResourceController
{
    public function __construct(
        private PurchaseReceiptService $receipts,
        private PurchaseService $purchases,
    ) {}

    protected function modelClass(): string
    {
        return PurchaseReceipt::class;
    }

    protected function resourceClass(): string
    {
        return GenericAdminResource::class;
    }

    public function index(Request $request): JsonResponse
    {
        $query = PurchaseReceipt::query()
            ->with(['purchaseOrder', 'warehouse', 'items'])
            ->orderByDesc('id');

        return ApiResponse::paginated(
            $query->paginate((int) $request->input('per_page', 25)),
            GenericAdminResource::class
        );
    }

    public function show(string $id): JsonResponse
    {
        $receipt = PurchaseReceipt::query()
            ->with(['purchaseOrder.items', 'warehouse', 'items.inventoryItem'])
            ->where('public_id', $id)
            ->firstOrFail();

        return ApiResponse::success(new GenericAdminResource($receipt));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'purchase_order_id' => ['required', 'string', 'exists:purchase_orders,public_id'],
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'received_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
            'items' => ['nullable', 'array'],
            'items.*.purchase_order_item_id' => ['required_with:items', 'integer', 'exists:purchase_order_items,id'],
            'items.*.quantity' => ['required_with:items', 'numeric', 'gt:0'],
            'items.*.unit_cost' => ['nullable', 'numeric', 'min:0'],
        ]);

        $receipt = $this->purchases->createReceipt($data, $request->user());

        return ApiResponse::success(new GenericAdminResource($receipt), 'Receipt created.', 201);
    }

    public function storeItem(Request $request, PurchaseReceipt $purchaseReceipt): JsonResponse
    {
        $data = $request->validate([
            'purchase_order_item_id' => ['required', 'integer', 'exists:purchase_order_items,id'],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'unit_cost' => ['nullable', 'numeric', 'min:0'],
            'lot_number' => ['nullable', 'string', 'max:100'],
            'expiry_date' => ['nullable', 'date'],
        ]);

        $item = $this->purchases->addReceiptItem($purchaseReceipt, $data);

        return ApiResponse::success(new GenericAdminResource($item), 'Receipt line added.', 201);
    }

    public function post(Request $request, PurchaseReceipt $purchaseReceipt): JsonResponse
    {
        $receipt = $this->receipts->post($purchaseReceipt, $request->user());

        return ApiResponse::success(new GenericAdminResource($receipt), 'Receipt posted.');
    }
}
