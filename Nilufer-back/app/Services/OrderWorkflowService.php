<?php

namespace App\Services;

use App\Enums\FulfillmentStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\RefundStatus;
use App\Enums\StockDirection;
use App\Enums\StockTransactionType;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\RefundItem;
use App\Models\StockBalance;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class OrderWorkflowService
{
    public function __construct(
        private InventoryService $inventory,
        private AuditService $audit,
    ) {}

    public function transition(Order $order, string $status, User $actor, ?string $note = null): Order
    {
        $target = OrderStatus::from($status);
        $current = $order->status;

        if ($current === $target) {
            return $order;
        }

        $allowed = match ($current) {
            OrderStatus::Pending => [OrderStatus::Confirmed, OrderStatus::Cancelled],
            OrderStatus::Confirmed => [OrderStatus::Processing, OrderStatus::Cancelled],
            OrderStatus::Processing => [OrderStatus::Shipped, OrderStatus::Cancelled],
            OrderStatus::Shipped => [OrderStatus::Delivered, OrderStatus::Cancelled],
            OrderStatus::Delivered => [OrderStatus::Completed],
            default => [],
        };

        if (! in_array($target, $allowed, true)) {
            throw new RuntimeException("Cannot move an order from {$current->value} to {$target->value}.");
        }

        return DB::transaction(function () use ($order, $current, $target, $actor, $note) {
            $order->update([
                'status' => $target,
                'cancelled_at' => $target === OrderStatus::Cancelled ? now() : $order->cancelled_at,
                'completed_at' => $target === OrderStatus::Completed ? now() : $order->completed_at,
            ]);

            OrderStatusHistory::query()->create([
                'order_id' => $order->id,
                'old_status' => $current,
                'new_status' => $target,
                'note' => $note,
                'changed_by' => $actor->id,
            ]);

            $this->audit->log('order.status_changed', $order, [
                'status' => $current->value,
            ], [
                'status' => $target->value,
            ], $actor->id);

            return $this->freshOrder($order);
        });
    }

    public function fulfill(Order $order, int $warehouseId, User $actor): Order
    {
        if ($order->fulfillment_status === FulfillmentStatus::Fulfilled) {
            throw new RuntimeException('This order is already fulfilled.');
        }

        if (in_array($order->status, [OrderStatus::Cancelled, OrderStatus::Completed], true)) {
            throw new RuntimeException('This order cannot be fulfilled.');
        }

        return DB::transaction(function () use ($order, $warehouseId, $actor) {
            $order->load('items.productVariant.inventoryItem');
            $lines = [];

            foreach ($order->items as $item) {
                $inventoryItemId = $item->inventory_item_id
                    ?? $item->productVariant?->inventoryItem?->id;

                if (! $inventoryItemId) {
                    throw new RuntimeException("No inventory item is linked for {$item->product_name_snapshot}.");
                }

                $balance = StockBalance::query()
                    ->where('inventory_item_id', $inventoryItemId)
                    ->where('warehouse_id', $warehouseId)
                    ->lockForUpdate()
                    ->first();

                $unitCost = (float) ($balance->average_unit_cost ?? $item->unit_cost_snapshot);

                $lines[] = [
                    'inventory_item_id' => $inventoryItemId,
                    'warehouse_id' => $warehouseId,
                    'direction' => StockDirection::Out,
                    'quantity' => (string) $item->quantity,
                    'unit_cost' => number_format($unitCost, 4, '.', ''),
                ];

                if (! $item->inventory_item_id) {
                    $item->update(['inventory_item_id' => $inventoryItemId]);
                }
            }

            if ($lines !== []) {
                $this->inventory->postTransaction(
                    StockTransactionType::Sale,
                    $lines,
                    $actor,
                    Order::class,
                    $order->id,
                    "Fulfill {$order->order_number}"
                );
            }

            $from = $order->status;
            $order->update([
                'fulfillment_status' => FulfillmentStatus::Fulfilled,
                'status' => in_array($order->status, [OrderStatus::Pending, OrderStatus::Confirmed], true)
                    ? OrderStatus::Processing
                    : $order->status,
            ]);

            if ($from !== $order->status) {
                OrderStatusHistory::query()->create([
                    'order_id' => $order->id,
                    'old_status' => $from,
                    'new_status' => $order->status,
                    'note' => 'Stock deducted on fulfillment.',
                    'changed_by' => $actor->id,
                ]);
            }

            $this->audit->log('order.fulfilled', $order, null, [
                'order_number' => $order->order_number,
            ], $actor->id);

            return $this->freshOrder($order);
        });
    }

    public function recordPayment(Order $order, array $data, User $actor): Payment
    {
        $amount = (float) $data['amount'];
        $rate = (float) ($data['exchange_rate_to_base'] ?? $order->exchange_rate_to_base);

        $payment = Payment::query()->create([
            'order_id' => $order->id,
            'payment_number' => 'PAY-'.now()->format('Ymd').'-'.strtoupper(substr(uniqid(), -6)),
            'method' => $data['method'] ?? PaymentMethod::Cash->value,
            'status' => PaymentStatus::Paid,
            'currency_code' => $data['currency_code'] ?? $order->currency_code,
            'amount' => number_format($amount, 4, '.', ''),
            'base_amount' => number_format($amount * $rate, 4, '.', ''),
            'reference' => $data['reference'] ?? null,
            'paid_at' => $data['paid_at'] ?? now(),
            'received_by' => $actor->id,
        ]);

        $paid = (float) $order->payments()->where('status', PaymentStatus::Paid->value)->sum('amount');
        $order->update([
            'payment_status' => $paid + 0.0001 >= (float) $order->grand_total
                ? PaymentStatus::Paid
                : PaymentStatus::Pending,
        ]);

        $this->audit->log('order.payment_recorded', $payment, null, [
            'order_number' => $order->order_number,
            'amount' => $amount,
        ], $actor->id);

        return $payment->fresh();
    }

    public function refund(Order $order, array $data, User $actor): Refund
    {
        if ($order->status === OrderStatus::Cancelled) {
            throw new RuntimeException('Cancelled orders cannot be refunded.');
        }

        return DB::transaction(function () use ($order, $data, $actor) {
            $order->load('items');
            $amount = 0.0;
            $restockLines = [];

            $refund = Refund::query()->create([
                'order_id' => $order->id,
                'refund_number' => 'REF-'.now()->format('Ymd').'-'.strtoupper(substr(uniqid(), -6)),
                'amount' => '0.0000',
                'base_amount' => '0.0000',
                'reason' => $data['reason'],
                'status' => RefundStatus::Processed,
                'processed_by' => $actor->id,
                'processed_at' => now(),
            ]);

            foreach ($data['items'] as $line) {
                /** @var OrderItem $orderItem */
                $orderItem = $order->items->firstWhere('id', (int) $line['order_item_id']);
                if (! $orderItem) {
                    throw new RuntimeException('Refund item does not belong to this order.');
                }

                $quantity = (float) $line['quantity'];
                $lineAmount = $quantity * ((float) $orderItem->unit_price);
                $amount += $lineAmount;

                RefundItem::query()->create([
                    'refund_id' => $refund->id,
                    'order_item_id' => $orderItem->id,
                    'quantity' => number_format($quantity, 4, '.', ''),
                    'amount' => number_format($lineAmount, 4, '.', ''),
                ]);

                if ($order->fulfillment_status === FulfillmentStatus::Fulfilled && $orderItem->inventory_item_id) {
                    $restockLines[] = [
                        'inventory_item_id' => $orderItem->inventory_item_id,
                        'warehouse_id' => (int) $data['warehouse_id'],
                        'direction' => StockDirection::In,
                        'quantity' => (string) $quantity,
                        'unit_cost' => (string) $orderItem->unit_cost_snapshot,
                    ];
                }
            }

            $rate = (float) $order->exchange_rate_to_base;
            $refund->update([
                'amount' => number_format($amount, 4, '.', ''),
                'base_amount' => number_format($amount * $rate, 4, '.', ''),
            ]);

            if ($restockLines !== []) {
                $this->inventory->postTransaction(
                    StockTransactionType::Return,
                    $restockLines,
                    $actor,
                    Refund::class,
                    $refund->id,
                    "Refund {$refund->refund_number}"
                );
            }

            $refunded = (float) $order->refunds()->where('status', RefundStatus::Processed->value)->sum('amount');
            $order->update([
                'payment_status' => $refunded + 0.0001 >= (float) $order->grand_total
                    ? PaymentStatus::Refunded
                    : $order->payment_status,
            ]);

            $this->audit->log('order.refunded', $refund, null, [
                'order_number' => $order->order_number,
                'amount' => $amount,
            ], $actor->id);

            return $refund->fresh(['items']);
        });
    }

    private function freshOrder(Order $order): Order
    {
        return $order->fresh([
            'items',
            'payments',
            'refunds.items',
            'statusHistories',
            'addresses',
        ]) ?? $order;
    }
}
