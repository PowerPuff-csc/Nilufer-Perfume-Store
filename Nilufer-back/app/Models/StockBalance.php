<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'quantity',
    'average_unit_cost',
    'updated_at',
])]
class StockBalance extends Model
{
    public $incrementing = false;

    public $timestamps = false;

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

    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:4',
            'average_unit_cost' => 'decimal:4',
            'updated_at' => 'datetime',
        ];
    }
}