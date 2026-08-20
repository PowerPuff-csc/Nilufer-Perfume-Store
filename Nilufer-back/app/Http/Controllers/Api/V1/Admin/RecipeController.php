<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\Recipe;
use App\Models\RecipeItem;
use App\Services\ProductionService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RecipeController extends AdminResourceController
{
    public function __construct(private ProductionService $production) {}

    protected function modelClass(): string
    {
        return Recipe::class;
    }

    protected function resourceClass(): string
    {
        return GenericAdminResource::class;
    }

    public function index(Request $request): JsonResponse
    {
        $query = Recipe::query()
            ->with(['productVariant', 'items.inventoryItem', 'outputUnit'])
            ->orderByDesc('id');

        return ApiResponse::paginated(
            $query->paginate((int) $request->input('per_page', 25)),
            GenericAdminResource::class
        );
    }

    public function show(string $id): JsonResponse
    {
        $recipe = Recipe::query()
            ->with(['productVariant.inventoryItem', 'items.inventoryItem', 'outputUnit'])
            ->where('public_id', $id)
            ->firstOrFail();

        return ApiResponse::success(new GenericAdminResource($recipe));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_variant_id' => ['required'],
            'version' => ['nullable', 'integer', 'min:1'],
            'output_quantity' => ['required', 'numeric', 'gt:0'],
            'output_unit_id' => ['required', 'integer', 'exists:units,id'],
            'effective_from' => ['nullable', 'date'],
            'items' => ['nullable', 'array'],
            'items.*.inventory_item_id' => ['required_with:items', 'string'],
            'items.*.quantity_required' => ['required_with:items', 'numeric', 'gt:0'],
            'items.*.wastage_percentage' => ['nullable', 'numeric', 'min:0'],
            'items.*.unit_id' => ['nullable', 'integer', 'exists:units,id'],
        ]);

        $recipe = $this->production->createRecipe($data);

        return ApiResponse::success(new GenericAdminResource($recipe), 'Recipe created.', 201);
    }

    public function storeItem(Request $request, Recipe $recipe): JsonResponse
    {
        $data = $request->validate([
            'inventory_item_id' => ['required', 'string'],
            'quantity_required' => ['required', 'numeric', 'gt:0'],
            'wastage_percentage' => ['nullable', 'numeric', 'min:0'],
            'unit_id' => ['nullable', 'integer', 'exists:units,id'],
        ]);

        $item = $this->production->addRecipeItem($recipe, $data);

        return ApiResponse::success(new GenericAdminResource($item), 'Ingredient added.', 201);
    }

    public function destroyItem(Recipe $recipe, RecipeItem $item): JsonResponse
    {
        if ($item->recipe_id !== $recipe->id) {
            return ApiResponse::error('Ingredient does not belong to this recipe.', 404);
        }

        $item->delete();

        return ApiResponse::message('Ingredient removed.');
    }

    public function activate(Recipe $recipe): JsonResponse
    {
        $record = $this->production->activate($recipe);

        return ApiResponse::success(new GenericAdminResource($record), 'Recipe activated.');
    }
}
