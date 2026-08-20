<?php

namespace App\Services;

use App\Enums\OrderSource;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\FulfillmentStatus;
use App\Enums\StockDirection;
use App\Enums\StockTransactionType;
use App\Models\InventoryItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class SalesService
{
    public function __construct(private InventoryService $inventory) {}

    public function recordDirectSale(array $data, User $actor): Order
    {
        return DB::transaction(function () use ($data, $actor) {
            $warehouse = DB::table('warehouses')
                ->where('id', $data['warehouse_id'])
                ->where('is_active', true)
                ->first();

            if (! $warehouse) {
                throw new RuntimeException('The selected warehouse is inactive or unavailable.');
            }

            $lines = $data['items'] ?? [[
                'inventory_item_id' => $data['inventory_item_id'],
                'quantity' => $data['quantity'],
                'unit_price' => $data['unit_price'],
            ]];

            if ($lines === []) {
                throw new RuntimeException('Add at least one product line.');
            }

            $resolved = [];
            $stockLines = [];
            $subtotal = 0.0;

            foreach ($lines as $line) {
                $item = InventoryItem::query()
                    ->where('public_id', $line['inventory_item_id'])
                    ->where('is_active', true)
                    ->firstOrFail();

                $balance = DB::table('stock_balances')
                    ->where('inventory_item_id', $item->id)
                    ->where('warehouse_id', $data['warehouse_id'])
                    ->lockForUpdate()
                    ->first();

                $quantity = (float) $line['quantity'];
                $unitPrice = (float) $line['unit_price'];

                if (! $balance || (float) $balance->quantity < $quantity) {
                    throw new RuntimeException("Insufficient stock for {$item->name}.");
                }

                $unitCost = (float) $balance->average_unit_cost;
                $lineTotal = $quantity * $unitPrice;
                $subtotal += $lineTotal;

                $resolved[] = [
                    'item' => $item,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'unit_cost' => $unitCost,
                    'line_total' => $lineTotal,
                ];

                $stockLines[] = [
                    'inventory_item_id' => $item->id,
                    'warehouse_id' => $data['warehouse_id'],
                    'direction' => StockDirection::Out,
                    'quantity' => (string) $quantity,
                    'unit_cost' => (string) $unitCost,
                ];
            }

            $rate = (float) ($data['exchange_rate_to_base'] ?? 1);
            $baseTotal = $subtotal * $rate;

            $order = Order::query()->create([
                'order_number' => $this->generateOrderNumber(),
                'source' => OrderSource::Desktop,
                'status' => OrderStatus::Completed,
                'payment_status' => PaymentStatus::Paid,
                'fulfillment_status' => FulfillmentStatus::Fulfilled,
                'currency_code' => $data['currency_code'] ?? 'USD',
                'exchange_rate_to_base' => number_format($rate, 4, '.', ''),
                'subtotal' => $subtotal,
                'discount_total' => '0.0000',
                'shipping_total' => '0.0000',
                'tax_total' => '0.0000',
                'grand_total' => $subtotal,
                'base_grand_total' => $baseTotal,
                'customer_name' => $data['customer_name'],
                'customer_email' => $data['customer_email'] ?? null,
                'customer_phone' => $data['customer_phone'],
                'customer_notes' => $data['customer_notes'] ?? null,
                'internal_notes' => $data['internal_notes'] ?? null,
                'placed_at' => now(),
                'completed_at' => now(),
                'created_by' => $actor->id,
            ]);

            foreach ($resolved as $row) {
                OrderItem::query()->create([
                    'order_id' => $order->id,
                    'inventory_item_id' => $row['item']->id,
                    'sku_snapshot' => $row['item']->sku,
                    'product_name_snapshot' => $row['item']->name,
                    'variant_name_snapshot' => 'Standard',
                    'quantity' => $row['quantity'],
                    'unit_price' => $row['unit_price'],
                    'unit_cost_snapshot' => $row['unit_cost'],
                    'discount_total' => '0.0000',
                    'tax_total' => '0.0000',
                    'line_total' => $row['line_total'],
                    'base_line_total' => $row['line_total'] * $rate,
                ]);
            }

            $this->inventory->postTransaction(
                StockTransactionType::Sale,
                $stockLines,
                $actor,
                Order::class,
                $order->id,
                "Direct sale {$order->order_number}"
            );

            return $order->fresh(['items']);
        });
    }

    private function generateOrderNumber(): string
    {
        return 'NIL-'.now()->format('Ymd').'-'.strtoupper(substr(uniqid(), -6));
    }
}