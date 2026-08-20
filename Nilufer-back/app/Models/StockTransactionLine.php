<?php

namespace App\Models;

use App\Enums\StockDirection;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'stock_transaction_id',
    'inventory_item_id',
    'warehouse_id',
    'inventory_lot_id',
    'direction',
    'quantity',
    'unit_cost',
])]
class StockTransactionLine extends Model
{
    /**
     * @return BelongsTo<StockTransaction, $this>
     */
    public function stockTransaction(): BelongsTo
    {
        return $this->belongsTo(StockTransaction::class);
    }

    /**
     * @return BelongsTo<InventoryItem, $this>
     */
    public function inventoryItem(): BelongsTo
    {
        return $this->belongsTo(InventoryItem::class);
    }

    /**
     * @return BelongsTo<Warehouse, $this>
     */
    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    /**
     * @return BelongsTo<InventoryLot, $this>
     */
    public function inventoryLot(): BelongsTo
    {
        return $this->belongsTo(InventoryLot::class);
    }

    protected function casts(): array
    {
        return [
            'direction' => StockDirection::class,
            'quantity' => 'decimal:4',
            'unit_cost' => 'decimal:4',
        ];
    }
}
