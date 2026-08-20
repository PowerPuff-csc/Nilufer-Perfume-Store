<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'inventory_item_id',
    'warehouse_id',
    'lot_number',
    'expiry_date',
    'received_at',
    'unit_cost',
    'remaining_quantity',
])]
class InventoryLot extends Model
{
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
     * @return HasMany<StockTransactionLine, $this>
     */
    public function stockTransactionLines(): HasMany
    {
        return $this->hasMany(StockTransactionLine::class);
    }

    /**
     * @return HasMany<ProductionBatchConsumption, $this>
     */
    public function productionBatchConsumptions(): HasMany
    {
        return $this->hasMany(ProductionBatchConsumption::class);
    }

    protected function casts(): array
    {
        return [
            'expiry_date' => 'date',
            'received_at' => 'datetime',
            'unit_cost' => 'decimal:4',
            'remaining_quantity' => 'decimal:4',
        ];
    }
}
