<?php

namespace App\Services;

use App\Enums\ProductionBatchStatus;
use App\Enums\RecipeStatus;
use App\Enums\StockDirection;
use App\Enums\StockTransactionType;
use App\Models\InventoryItem;
use App\Models\ProductionBatch;
use App\Models\ProductionBatchConsumption;
use App\Models\Recipe;
use App\Models\RecipeItem;
use App\Models\StockBalance;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class ProductionService
{
    public function __construct(
        private InventoryService $inventory,
        private AuditService $audit,
    ) {}

    public function createRecipe(array $data): Recipe
    {
        return DB::transaction(function () use ($data) {
            $variant = \App\Models\ProductVariant::query()
                ->where(function ($query) use ($data) {
                    $query->where('public_id', $data['product_variant_id']);
                    if (is_numeric($data['product_variant_id'])) {
                        $query->orWhere('id', $data['product_variant_id']);
                    }
                })
                ->firstOrFail();

            $recipe = Recipe::query()->create([
                'product_variant_id' => $variant->id,
                'version' => $data['version'] ?? 1,
                'output_quantity' => $data['output_quantity'],
                'output_unit_id' => $data['output_unit_id'],
                'status' => RecipeStatus::Draft,
                'effective_from' => $data['effective_from'] ?? now()->toDateString(),
            ]);

            foreach ($data['items'] ?? [] as $item) {
                $this->addRecipeItem($recipe, $item);
            }

            return $recipe->fresh(['items.inventoryItem', 'productVariant', 'outputUnit']);
        });
    }

    public function addRecipeItem(Recipe $recipe, array $item): RecipeItem
    {
        if ($recipe->status !== RecipeStatus::Draft) {
            throw new RuntimeException('Only draft recipes can be edited.');
        }

        $inventoryItem = InventoryItem::query()
            ->where('public_id', $item['inventory_item_id'])
            ->firstOrFail();

        return RecipeItem::query()->create([
            'recipe_id' => $recipe->id,
            'inventory_item_id' => $inventoryItem->id,
            'quantity_required' => number_format((float) $item['quantity_required'], 4, '.', ''),
            'wastage_percentage' => number_format((float) ($item['wastage_percentage'] ?? 0), 4, '.', ''),
            'unit_id' => $item['unit_id'] ?? $inventoryItem->unit_id,
        ]);
    }

    public function activate(Recipe $recipe): Recipe
    {
        if ($recipe->items()->count() === 0) {
            throw new RuntimeException('Add ingredients before activating the recipe.');
        }

        $recipe->update(['status' => RecipeStatus::Active]);

        return $recipe->fresh(['items.inventoryItem', 'productVariant']);
    }

    public function createBatch(array $data, User $actor): ProductionBatch
    {
        $recipe = Recipe::query()
            ->with('items')
            ->where('public_id', $data['recipe_id'])
            ->firstOrFail();

        if ($recipe->status !== RecipeStatus::Active) {
            throw new RuntimeException('Only active recipes can be produced.');
        }

        return DB::transaction(function () use ($data, $actor, $recipe) {
            $batch = ProductionBatch::query()->create([
                'batch_number' => 'BAT-'.now()->format('Ymd').'-'.strtoupper(substr(uniqid(), -6)),
                'recipe_id' => $recipe->id,
                'warehouse_id' => $data['warehouse_id'],
                'planned_quantity' => $data['planned_quantity'],
                'actual_quantity' => $data['actual_quantity'] ?? $data['planned_quantity'],
                'status' => ProductionBatchStatus::Draft,
                'notes' => $data['notes'] ?? null,
                'created_by' => $actor->id,
                'started_at' => now(),
            ]);

            $this->seedConsumptions($batch, $recipe);

            return $batch->fresh(['recipe.productVariant', 'consumptions.inventoryItem', 'warehouse']);
        });
    }

    public function complete(ProductionBatch $batch, User $actor): ProductionBatch
    {
        if (! in_array($batch->status, [ProductionBatchStatus::Draft, ProductionBatchStatus::InProgress], true)) {
            throw new RuntimeException('Batch cannot be completed from current status.');
        }

        $batch->load(['recipe.productVariant.inventoryItem', 'consumptions']);

        if ($batch->consumptions->isEmpty()) {
            $this->seedConsumptions($batch, $batch->recipe);
            $batch->load('consumptions');
        }

        $consumptionLines = [];
        foreach ($batch->consumptions as $consumption) {
            $consumptionLines[] = [
                'inventory_item_id' => $consumption->inventory_item_id,
                'warehouse_id' => $batch->warehouse_id,
                'inventory_lot_id' => $consumption->inventory_lot_id,
                'direction' => StockDirection::Out,
                'quantity' => (string) $consumption->quantity,
                'unit_cost' => (string) $consumption->unit_cost_snapshot,
            ];
        }

        if ($consumptionLines !== []) {
            $this->inventory->postTransaction(
                StockTransactionType::ProductionConsumption,
                $consumptionLines,
                $actor,
                $batch->getMorphClass(),
                $batch->id,
            );
        }

        $outputItem = $batch->recipe->productVariant?->inventoryItem;
        if ($outputItem) {
            $totalCost = $batch->consumptions->sum(fn ($c) => (float) $c->quantity * (float) $c->unit_cost_snapshot);
            $qty = (float) ($batch->actual_quantity ?? $batch->planned_quantity);
            $unitCost = $qty > 0 ? $totalCost / $qty : 0;

            $this->inventory->postTransaction(
                StockTransactionType::ProductionOutput,
                [[
                    'inventory_item_id' => $outputItem->id,
                    'warehouse_id' => $batch->warehouse_id,
                    'direction' => StockDirection::In,
                    'quantity' => (string) $qty,
                    'unit_cost' => number_format($unitCost, 4, '.', ''),
                ]],
                $actor,
                $batch->getMorphClass(),
                $batch->id,
            );
        }

        $batch->update([
            'status' => ProductionBatchStatus::Completed,
            'completed_at' => now(),
            'completed_by' => $actor->id,
        ]);

        $this->audit->log('production_batch.completed', $batch, null, ['batch_number' => $batch->batch_number], $actor->id);

        return $batch->fresh(['recipe.productVariant', 'consumptions.inventoryItem']);
    }

    private function seedConsumptions(ProductionBatch $batch, Recipe $recipe): void
    {
        $recipe->loadMissing('items');
        $scale = (float) $recipe->output_quantity > 0
            ? (float) $batch->planned_quantity / (float) $recipe->output_quantity
            : 1;

        foreach ($recipe->items as $item) {
            $needed = (float) $item->quantity_required * (1 + ((float) $item->wastage_percentage / 100)) * $scale;
            $balance = StockBalance::query()
                ->where('inventory_item_id', $item->inventory_item_id)
                ->where('warehouse_id', $batch->warehouse_id)
                ->first();

            ProductionBatchConsumption::query()->create([
                'production_batch_id' => $batch->id,
                'inventory_item_id' => $item->inventory_item_id,
                'quantity' => number_format($needed, 4, '.', ''),
                'unit_cost_snapshot' => number_format((float) ($balance->average_unit_cost ?? 0), 4, '.', ''),
            ]);
        }
    }
}
