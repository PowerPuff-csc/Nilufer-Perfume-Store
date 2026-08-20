<?php

namespace App\Services;

use App\Enums\StockDirection;
use App\Enums\StockTransactionStatus;
use App\Enums\StockTransactionType;
use App\Models\InventoryLot;
use App\Models\StockBalance;
use App\Models\StockTransaction;
use App\Models\StockTransactionLine;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class InventoryService
{
    public function __construct(private AuditService $audit) {}

    /**
     * @param  array<int, array{inventory_item_id:int,warehouse_id:int,inventory_lot_id?:int|null,direction:StockDirection,quantity:string,unit_cost:string}>  $lines
     */
    public function postTransaction(
        StockTransactionType $type,
        array $lines,
        User $actor,
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?string $reason = null,
        ?StockTransaction $existing = null,
    ): StockTransaction {
        return DB::transaction(function () use ($type, $lines, $actor, $referenceType, $referenceId, $reason, $existing) {
            $transaction = $existing ?? StockTransaction::query()->create([
                'transaction_number' => $this->generateTransactionNumber(),
                'type' => $type,
                'status' => StockTransactionStatus::Draft,
                'transaction_date' => now()->toDateString(),
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'reason' => $reason,
                'created_by' => $actor->id,
            ]);

            if ($transaction->status !== StockTransactionStatus::Draft) {
                throw new RuntimeException('Only draft transactions can be posted.');
            }

            foreach ($lines as $line) {
                StockTransactionLine::query()->create([
                    'stock_transaction_id' => $transaction->id,
                    'inventory_item_id' => $line['inventory_item_id'],
                    'warehouse_id' => $line['warehouse_id'],
                    'inventory_lot_id' => $line['inventory_lot_id'] ?? null,
                    'direction' => $line['direction'],
                    'quantity' => $line['quantity'],
                    'unit_cost' => $line['unit_cost'],
                ]);

                $this->applyLineToBalance(
                    $line['inventory_item_id'],
                    $line['warehouse_id'],
                    $line['direction'],
                    $line['quantity'],
                    $line['unit_cost'],
                    $line['inventory_lot_id'] ?? null,
                );
            }

            $transaction->update([
                'status' => StockTransactionStatus::Posted,
                'posted_by' => $actor->id,
                'posted_at' => now(),
            ]);

            $this->audit->log('stock_transaction.posted', $transaction, null, [
                'transaction_number' => $transaction->transaction_number,
                'type' => $transaction->type->value,
            ], $actor->id);

            return $transaction->fresh(['lines']);
        });
    }

    public function voidTransaction(StockTransaction $transaction, User $actor, ?string $reason = null): StockTransaction
    {
        if ($transaction->status !== StockTransactionStatus::Posted) {
            throw new RuntimeException('Only posted transactions can be voided.');
        }

        return DB::transaction(function () use ($transaction, $actor, $reason) {
            $transaction->loadMissing('lines');
            $reversalLines = [];

            foreach ($transaction->lines as $line) {
                $reversalLines[] = [
                    'inventory_item_id' => $line->inventory_item_id,
                    'warehouse_id' => $line->warehouse_id,
                    'inventory_lot_id' => $line->inventory_lot_id,
                    'direction' => $line->direction === StockDirection::In ? StockDirection::Out : StockDirection::In,
                    'quantity' => (string) $line->quantity,
                    'unit_cost' => (string) $line->unit_cost,
                ];
            }

            $reversal = StockTransaction::query()->create([
                'transaction_number' => $this->generateTransactionNumber(),
                'type' => StockTransactionType::VoidReversal,
                'status' => StockTransactionStatus::Draft,
                'transaction_date' => now()->toDateString(),
                'reference_type' => $transaction->getMorphClass(),
                'reference_id' => $transaction->id,
                'reason' => $reason ?? 'Void reversal',
                'created_by' => $actor->id,
            ]);

            $this->postTransaction(
                StockTransactionType::VoidReversal,
                $reversalLines,
                $actor,
                existing: $reversal,
            );

            $transaction->update([
                'status' => StockTransactionStatus::Voided,
                'voided_by' => $actor->id,
                'voided_at' => now(),
            ]);

            $this->audit->log('stock_transaction.voided', $transaction, null, [
                'reversal_id' => $reversal->id,
            ], $actor->id);

            return $transaction->fresh();
        });
    }

    private function applyLineToBalance(
        int $inventoryItemId,
        int $warehouseId,
        StockDirection $direction,
        string $quantity,
        string $unitCost,
        ?int $lotId,
    ): void {
        $balance = StockBalance::query()
            ->where('inventory_item_id', $inventoryItemId)
            ->where('warehouse_id', $warehouseId)
            ->lockForUpdate()
            ->first();

        if (! $balance) {
            \Illuminate\Support\Facades\DB::table('stock_balances')->insert([
                'inventory_item_id' => $inventoryItemId,
                'warehouse_id' => $warehouseId,
                'quantity' => '0.0000',
                'average_unit_cost' => '0.0000',
                'updated_at' => now(),
            ]);

            $balance = StockBalance::query()
                ->where('inventory_item_id', $inventoryItemId)
                ->where('warehouse_id', $warehouseId)
                ->lockForUpdate()
                ->first();
        }

        $currentQty = (float) $balance->quantity;
        $currentCost = (float) $balance->average_unit_cost;
        $lineQty = (float) $quantity;
        $lineCost = (float) $unitCost;

        if ($direction === StockDirection::In) {
            $newQty = $currentQty + $lineQty;
            $newAvg = $newQty > 0
                ? (($currentQty * $currentCost) + ($lineQty * $lineCost)) / $newQty
                : 0;
DB::table('stock_balances')
    ->where('inventory_item_id', $inventoryItemId)
    ->where('warehouse_id', $warehouseId)
    ->update([
        'quantity' => number_format($newQty, 4, '.', ''),
        'average_unit_cost' => number_format($newAvg, 4, '.', ''),
        'updated_at' => now(),
    ]);

            if ($lotId) {
                $lot = InventoryLot::query()->lockForUpdate()->find($lotId);
                if ($lot) {
                    $lot->update([
                        'remaining_quantity' => number_format((float) $lot->remaining_quantity + $lineQty, 4, '.', ''),
                    ]);
                }
            }
        } else {
            $newQty = $currentQty - $lineQty;

            if ($newQty < 0 && ! config('nilufer.allow_negative_stock')) {
                throw new RuntimeException('Insufficient stock for inventory item '.$inventoryItemId);
            }

DB::table('stock_balances')
    ->where('inventory_item_id', $inventoryItemId)
    ->where('warehouse_id', $warehouseId)
    ->update([
        'quantity' => number_format($newQty, 4, '.', ''),
        'updated_at' => now(),
    ]);

            if ($lotId) {
                $lot = InventoryLot::query()->lockForUpdate()->find($lotId);
                if ($lot) {
                    $lot->update([
                        'remaining_quantity' => number_format((float) $lot->remaining_quantity - $lineQty, 4, '.', ''),
                    ]);
                }
            }
        }
    }

    private function generateTransactionNumber(): string
    {
        return 'ST-'.now()->format('Ymd').'-'.strtoupper(substr(uniqid(), -6));
    }
}
