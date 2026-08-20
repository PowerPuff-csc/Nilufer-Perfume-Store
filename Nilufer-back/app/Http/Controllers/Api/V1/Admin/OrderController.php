<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\Order;
use App\Models\User;
use App\Services\OrderWorkflowService;
use App\Services\SalesService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends AdminResourceController
{
    public function __construct(
        private SalesService $sales,
        private OrderWorkflowService $workflow,
    ) {}

    protected function modelClass(): string
    {
        return Order::class;
    }

    protected function resourceClass(): string
    {
        return GenericAdminResource::class;
    }

    protected function searchableColumns(): array
    {
        return ['order_number', 'customer_name', 'customer_email', 'customer_phone'];
    }

    public function index(Request $request): JsonResponse
    {
        $query = Order::query()
            ->with('items')
            ->orderByDesc('id');

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function ($builder) use ($search): void {
                $builder
                    ->where('order_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_phone', 'like', "%{$search}%");
            });
        }

        if ($request->filled('source')) {
            $query->where('source', $request->input('source'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('payment_status')) {
            $query->where('payment_status', $request->input('payment_status'));
        }

        if ($request->boolean('unpaid_cod')) {
            $query->where('payment_method', 'cash_on_delivery')
                ->where('payment_status', 'pending');
        }

        return ApiResponse::paginated(
            $query->paginate((int) $request->input('per_page', 25)),
            GenericAdminResource::class
        );
    }

    public function show(string $id): JsonResponse
    {
        $order = Order::query()
            ->with(['items', 'payments', 'refunds.items', 'statusHistories', 'addresses'])
            ->where('public_id', $id)
            ->firstOrFail();

        return ApiResponse::success(new GenericAdminResource($order));
    }

    public function directSale(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'inventory_item_id' => ['required_without:items', 'string', 'exists:inventory_items,public_id'],
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'customer_name' => ['required', 'string', 'max:255'],
            'customer_phone' => ['required', 'string', 'max:50'],
            'customer_email' => ['nullable', 'email', 'max:255'],
            'quantity' => ['required_without:items', 'numeric', 'gt:0'],
            'unit_price' => ['required_without:items', 'numeric', 'min:0'],
            'items' => ['required_without:inventory_item_id', 'array', 'min:1'],
            'items.*.inventory_item_id' => ['required', 'string', 'exists:inventory_items,public_id'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'currency_code' => ['nullable', 'string', 'size:3', 'exists:currencies,code'],
            'exchange_rate_to_base' => ['nullable', 'numeric', 'gt:0'],
            'customer_notes' => ['nullable', 'string', 'max:1000'],
            'internal_notes' => ['nullable', 'string', 'max:1000'],
        ]);

        /** @var User $actor */
        $actor = $request->user();

        $order = $this->sales->recordDirectSale($validated, $actor);

        return ApiResponse::success(
            new GenericAdminResource($order),
            'Sale recorded successfully.',
            201
        );
    }

    public function transition(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:pending,confirmed,processing,shipped,delivered,completed,cancelled'],
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        $record = $this->workflow->transition($order, $data['status'], $request->user(), $data['note'] ?? null);

        return ApiResponse::success(new GenericAdminResource($record), 'Order status updated.');
    }

    public function fulfill(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate([
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
        ]);

        $record = $this->workflow->fulfill($order, (int) $data['warehouse_id'], $request->user());

        return ApiResponse::success(new GenericAdminResource($record), 'Order fulfilled and stock deducted.');
    }

    public function storePayment(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0'],
            'method' => ['required', 'in:cash,card,bank_transfer,other,cash_on_delivery,stripe,whish'],
            'currency_code' => ['nullable', 'string', 'size:3', 'exists:currencies,code'],
            'exchange_rate_to_base' => ['nullable', 'numeric', 'gt:0'],
            'reference' => ['nullable', 'string', 'max:255'],
            'paid_at' => ['nullable', 'date'],
        ]);

        $payment = $this->workflow->recordPayment($order, $data, $request->user());

        return ApiResponse::success(new GenericAdminResource($payment), 'Payment recorded.', 201);
    }

    public function storeRefund(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:2000'],
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.order_item_id' => ['required', 'integer', 'exists:order_items,id'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
        ]);

        $refund = $this->workflow->refund($order, $data, $request->user());

        return ApiResponse::success(new GenericAdminResource($refund), 'Refund processed.', 201);
    }
}
