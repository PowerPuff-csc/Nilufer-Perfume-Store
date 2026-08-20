<?php

namespace App\Services;

use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseReceiptStatus;
use App\Models\InventoryItem;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\PurchasePayment;
use App\Models\PurchaseReceipt;
use App\Models\PurchaseReceiptItem;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class PurchaseService
{
    public function __construct(private AuditService $audit) {}

    public function createOrder(array $data, User $actor): PurchaseOrder
    {
        $supplier = Supplier::query()
            ->where('is_active', true)
            ->where(function ($query) use ($data) {
                $query->where('public_id', $data['supplier_id']);
                if (is_numeric($data['supplier_id'])) {
                    $query->orWhere('id', $data['supplier_id']);
                }
            })
            ->first();

        if (! $supplier) {
            throw new RuntimeException('The selected supplier is inactive or unavailable.');
        }

        return DB::transaction(function () use ($data, $actor, $supplier) {
            $rate = (float) ($data['exchange_rate_to_base'] ?? 1);

            $order = PurchaseOrder::query()->create([
                'purchase_number' => $this->number('PO'),
                'supplier_id' => $supplier->id,
                'supplier_invoice_number' => $data['supplier_invoice_number'] ?? null,
                'status' => PurchaseOrderStatus::Draft,
                'order_date' => $data['order_date'] ?? now()->toDateString(),
                'expected_date' => $data['expected_date'] ?? null,
                'currency_code' => $data['currency_code'] ?? 'USD',
                'exchange_rate_to_base' => number_format($rate, 4, '.', ''),
                'subtotal' => '0.0000',
                'discount_total' => '0.0000',
                'tax_total' => '0.0000',
                'grand_total' => '0.0000',
                'base_grand_total' => '0.0000',
                'notes' => $data['notes'] ?? null,
                'created_by' => $actor->id,
            ]);

            foreach ($data['items'] ?? [] as $item) {
                $this->addItem($order, $item);
            }

            return $this->freshOrder($order);
        });
    }

    public function addItem(PurchaseOrder $order, array $item): PurchaseOrderItem
    {
        $this->assertDraft($order);

        $inventoryItem = InventoryItem::query()
            ->where('public_id', $item['inventory_item_id'])
            ->orWhere('id', $item['inventory_item_id'])
            ->firstOrFail();

        $quantity = (float) $item['ordered_quantity'];
        $unitCost = (float) $item['unit_cost'];
        $lineTotal = $quantity * $unitCost;

        $record = PurchaseOrderItem::query()->create([
            'purchase_order_id' => $order->id,
            'inventory_item_id' => $inventoryItem->id,
            'description_snapshot' => $item['description'] ?? $inventoryItem->name,
            'ordered_quantity' => number_format($quantity, 4, '.', ''),
            'received_quantity' => '0.0000',
            'unit_cost' => number_format($unitCost, 4, '.', ''),
            'discount_total' => '0.0000',
            'tax_total' => '0.0000',
            'line_total' => number_format($lineTotal, 4, '.', ''),
        ]);

        $this->recalculate($order);

        return $record;
    }

    public function updateItem(PurchaseOrder $order, PurchaseOrderItem $item, array $data): PurchaseOrderItem
    {
        $this->assertDraft($order);

        $quantity = (float) ($data['ordered_quantity'] ?? $item->ordered_quantity);
        $unitCost = (float) ($data['unit_cost'] ?? $item->unit_cost);

        $item->update([
            'ordered_quantity' => number_format($quantity, 4, '.', ''),
            'unit_cost' => number_format($unitCost, 4, '.', ''),
            'line_total' => number_format($quantity * $unitCost, 4, '.', ''),
        ]);

        $this->recalculate($order);

        return $item->fresh();
    }

    public function deleteItem(PurchaseOrder $order, PurchaseOrderItem $item): void
    {
        $this->assertDraft($order);
        $item->delete();
        $this->recalculate($order);
    }

    public function approve(PurchaseOrder $order, User $actor): PurchaseOrder
    {
        if ($order->status !== PurchaseOrderStatus::Draft) {
            throw new RuntimeException('Only draft purchase orders can be approved.');
        }

        if ($order->items()->count() === 0) {
            throw new RuntimeException('Add at least one line before approving the purchase order.');
        }

        $order->update([
            'status' => PurchaseOrderStatus::Ordered,
            'approved_by' => $actor->id,
            'approved_at' => now(),
        ]);

        $this->audit->log('purchase_order.approved', $order, null, [
            'purchase_number' => $order->purchase_number,
        ], $actor->id);

        return $this->freshOrder($order);
    }

    public function cancel(PurchaseOrder $order, User $actor): PurchaseOrder
    {
        if (in_array($order->status, [PurchaseOrderStatus::Received, PurchaseOrderStatus::Cancelled], true)) {
            throw new RuntimeException('This purchase order cannot be cancelled.');
        }

        $order->update(['status' => PurchaseOrderStatus::Cancelled]);

        $this->audit->log('purchase_order.cancelled', $order, null, [
            'purchase_number' => $order->purchase_number,
        ], $actor->id);

        return $this->freshOrder($order);
    }

    public function createReceipt(array $data, User $actor): PurchaseReceipt
    {
        $order = PurchaseOrder::query()
            ->where('public_id', $data['purchase_order_id'])
            ->firstOrFail();

        if (! in_array($order->status, [PurchaseOrderStatus::Ordered, PurchaseOrderStatus::PartiallyReceived], true)) {
            throw new RuntimeException('Only approved purchase orders can be received.');
        }

        return DB::transaction(function () use ($data, $actor, $order) {
            $receipt = PurchaseReceipt::query()->create([
                'receipt_number' => $this->number('PR'),
                'purchase_order_id' => $order->id,
                'warehouse_id' => $data['warehouse_id'],
                'received_at' => $data['received_at'] ?? now(),
                'received_by' => $actor->id,
                'status' => PurchaseReceiptStatus::Draft,
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($data['items'] ?? [] as $item) {
                $this->addReceiptItem($receipt, $item);
            }

            return $receipt->fresh(['items.inventoryItem', 'purchaseOrder', 'warehouse']);
        });
    }

    public function addReceiptItem(PurchaseReceipt $receipt, array $item): PurchaseReceiptItem
    {
        if ($receipt->status !== PurchaseReceiptStatus::Draft) {
            throw new RuntimeException('Only draft receipts can be edited.');
        }

        $poItem = PurchaseOrderItem::query()->findOrFail($item['purchase_order_item_id']);

        if ($poItem->purchase_order_id !== $receipt->purchase_order_id) {
            throw new RuntimeException('Receipt lines must belong to the same purchase order.');
        }

        return PurchaseReceiptItem::query()->create([
            'purchase_receipt_id' => $receipt->id,
            'purchase_order_item_id' => $poItem->id,
            'inventory_item_id' => $poItem->inventory_item_id,
            'lot_number' => $item['lot_number'] ?? null,
            'expiry_date' => $item['expiry_date'] ?? null,
            'quantity' => number_format((float) $item['quantity'], 4, '.', ''),
            'unit_cost' => number_format((float) ($item['unit_cost'] ?? $poItem->unit_cost), 4, '.', ''),
        ]);
    }

    public function recordPayment(PurchaseOrder $order, array $data, User $actor): PurchasePayment
    {
        if ($order->status === PurchaseOrderStatus::Cancelled) {
            throw new RuntimeException('Cannot record a payment against a cancelled purchase order.');
        }

        $amount = (float) $data['amount'];
        $rate = (float) ($data['exchange_rate_to_base'] ?? $order->exchange_rate_to_base);

        $payment = PurchasePayment::query()->create([
            'purchase_order_id' => $order->id,
            'amount' => number_format($amount, 4, '.', ''),
            'base_amount' => number_format($amount * $rate, 4, '.', ''),
            'currency_code' => $data['currency_code'] ?? $order->currency_code,
            'method' => $data['method'],
            'reference' => $data['reference'] ?? null,
            'paid_at' => $data['paid_at'] ?? now(),
            'created_by' => $actor->id,
        ]);

        $this->audit->log('purchase_payment.recorded', $payment, null, [
            'purchase_number' => $order->purchase_number,
            'amount' => $amount,
        ], $actor->id);

        return $payment->fresh();
    }

    public function markReceivedQuantities(PurchaseReceipt $receipt): void
    {
        $order = $receipt->purchaseOrder()->with('items')->firstOrFail();

        foreach ($receipt->items as $line) {
            $poItem = $order->items->firstWhere('id', $line->purchase_order_item_id);
            if (! $poItem) {
                continue;
            }

            $poItem->update([
                'received_quantity' => number_format(
                    (float) $poItem->received_quantity + (float) $line->quantity,
                    4,
                    '.',
                    ''
                ),
            ]);
        }

        $order->refresh()->load('items');
        $ordered = (float) $order->items->sum('ordered_quantity');
        $received = (float) $order->items->sum('received_quantity');

        $status = $received + 0.0001 >= $ordered
            ? PurchaseOrderStatus::Received
            : PurchaseOrderStatus::PartiallyReceived;

        $order->update(['status' => $status]);
    }

    private function recalculate(PurchaseOrder $order): void
    {
        $subtotal = (float) $order->items()->sum('line_total');
        $rate = (float) $order->exchange_rate_to_base;

        $order->update([
            'subtotal' => number_format($subtotal, 4, '.', ''),
            'grand_total' => number_format($subtotal, 4, '.', ''),
            'base_grand_total' => number_format($subtotal * $rate, 4, '.', ''),
        ]);
    }

    private function assertDraft(PurchaseOrder $order): void
    {
        if ($order->status !== PurchaseOrderStatus::Draft) {
            throw new RuntimeException('Only draft purchase orders can be edited.');
        }
    }

    private function freshOrder(PurchaseOrder $order): PurchaseOrder
    {
        return $order->fresh(['supplier', 'items.inventoryItem', 'payments', 'receipts']) ?? $order;
    }

    private function number(string $prefix): string
    {
        return $prefix.'-'.now()->format('Ymd').'-'.strtoupper(substr(uniqid(), -6));
    }
}
