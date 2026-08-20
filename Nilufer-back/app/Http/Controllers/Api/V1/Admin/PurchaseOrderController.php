<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Services\PurchaseService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PurchaseOrderController extends AdminResourceController
{
    public function __construct(private PurchaseService $purchases) {}

    protected function modelClass(): string
    {
        return PurchaseOrder::class;
    }

    protected function resourceClass(): string
    {
        return GenericAdminResource::class;
    }

    protected function searchableColumns(): array
    {
        return ['purchase_number', 'supplier_invoice_number'];
    }

    public function index(Request $request): JsonResponse
    {
        $query = PurchaseOrder::query()
            ->with(['supplier', 'items'])
            ->orderByDesc('id');

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function ($builder) use ($search): void {
                $builder
                    ->where('purchase_number', 'like', "%{$search}%")
                    ->orWhere('supplier_invoice_number', 'like', "%{$search}%");
            });
        }

        return ApiResponse::paginated(
            $query->paginate((int) $request->input('per_page', 25)),
            GenericAdminResource::class
        );
    }

    public function show(string $id): JsonResponse
    {
        $order = PurchaseOrder::query()
            ->with(['supplier', 'items.inventoryItem', 'payments', 'receipts.items'])
            ->where('public_id', $id)
            ->firstOrFail();

        return ApiResponse::success(new GenericAdminResource($order));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'supplier_id' => ['required'],
            'supplier_invoice_number' => ['nullable', 'string', 'max:100'],
            'order_date' => ['nullable', 'date'],
            'expected_date' => ['nullable', 'date'],
            'currency_code' => ['nullable', 'string', 'size:3', 'exists:currencies,code'],
            'exchange_rate_to_base' => ['nullable', 'numeric', 'gt:0'],
            'notes' => ['nullable', 'string'],
            'items' => ['nullable', 'array'],
            'items.*.inventory_item_id' => ['required_with:items', 'string'],
            'items.*.ordered_quantity' => ['required_with:items', 'numeric', 'gt:0'],
            'items.*.unit_cost' => ['required_with:items', 'numeric', 'min:0'],
        ]);

        $order = $this->purchases->createOrder($data, $request->user());

        return ApiResponse::success(new GenericAdminResource($order), 'Purchase order created.', 201);
    }

    public function storeItem(Request $request, PurchaseOrder $purchaseOrder): JsonResponse
    {
        $data = $request->validate([
            'inventory_item_id' => ['required', 'string'],
            'ordered_quantity' => ['required', 'numeric', 'gt:0'],
            'unit_cost' => ['required', 'numeric', 'min:0'],
            'description' => ['nullable', 'string', 'max:255'],
        ]);

        $item = $this->purchases->addItem($purchaseOrder, $data);

        return ApiResponse::success(new GenericAdminResource($item), 'Line added.', 201);
    }

    public function updateItem(Request $request, PurchaseOrder $purchaseOrder, PurchaseOrderItem $item): JsonResponse
    {
        $data = $request->validate([
            'ordered_quantity' => ['sometimes', 'numeric', 'gt:0'],
            'unit_cost' => ['sometimes', 'numeric', 'min:0'],
        ]);

        $record = $this->purchases->updateItem($purchaseOrder, $item, $data);

        return ApiResponse::success(new GenericAdminResource($record), 'Line updated.');
    }

    public function destroyItem(PurchaseOrder $purchaseOrder, PurchaseOrderItem $item): JsonResponse
    {
        $this->purchases->deleteItem($purchaseOrder, $item);

        return ApiResponse::message('Line removed.');
    }

    public function approve(Request $request, PurchaseOrder $purchaseOrder): JsonResponse
    {
        $order = $this->purchases->approve($purchaseOrder, $request->user());

        return ApiResponse::success(new GenericAdminResource($order), 'Purchase order approved.');
    }

    public function cancel(Request $request, PurchaseOrder $purchaseOrder): JsonResponse
    {
        $order = $this->purchases->cancel($purchaseOrder, $request->user());

        return ApiResponse::success(new GenericAdminResource($order), 'Purchase order cancelled.');
    }

    public function storePayment(Request $request, PurchaseOrder $purchaseOrder): JsonResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0'],
            'method' => ['required', 'in:cash,card,bank_transfer,other'],
            'currency_code' => ['nullable', 'string', 'size:3', 'exists:currencies,code'],
            'exchange_rate_to_base' => ['nullable', 'numeric', 'gt:0'],
            'reference' => ['nullable', 'string', 'max:255'],
            'paid_at' => ['nullable', 'date'],
        ]);

        $payment = $this->purchases->recordPayment($purchaseOrder, $data, $request->user());

        return ApiResponse::success(new GenericAdminResource($payment), 'Supplier payment recorded.', 201);
    }
}
