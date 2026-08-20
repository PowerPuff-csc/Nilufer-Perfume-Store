<?php

namespace App\Models;

use App\Concerns\HasPublicId;
use App\Enums\ProductionBatchStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'recipe_id',
    'warehouse_id',
    'batch_number',
    'planned_quantity',
    'actual_quantity',
    'status',
    'notes',
    'created_by',
    'started_at',
])]
class ProductionBatch extends Model
{
    use HasPublicId;

    /**
     * @return BelongsTo<Recipe, $this>
     */
    public function recipe(): BelongsTo
    {
        return $this->belongsTo(Recipe::class);
    }

    /**
     * @return BelongsTo<Warehouse, $this>
     */
    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function completer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'completed_by');
    }

    /**
     * @return HasMany<ProductionBatchConsumption, $this>
     */
    public function consumptions(): HasMany
    {
        return $this->hasMany(ProductionBatchConsumption::class);
    }

    public function getRouteKeyName(): string
    {
        return 'public_id';
    }

    protected function casts(): array
    {
        return [
            'status' => ProductionBatchStatus::class,
            'planned_quantity' => 'decimal:4',
            'actual_quantity' => 'decimal:4',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }
}
