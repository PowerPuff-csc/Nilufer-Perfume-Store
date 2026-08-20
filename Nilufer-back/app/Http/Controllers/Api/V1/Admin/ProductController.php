<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\Product;
use App\Services\CatalogueService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends AdminResourceController
{
    public function __construct(private CatalogueService $catalogue) {}

    protected function modelClass(): string
    {
        return Product::class;
    }

    protected function resourceClass(): string
    {
        return GenericAdminResource::class;
    }

    protected function searchableColumns(): array
    {
        return ['slug'];
    }

    public function index(Request $request): JsonResponse
    {
        $query = Product::query()
            ->with(['translations', 'variants.inventoryItem', 'images', 'category.translations'])
            ->orderByDesc('id');

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function ($builder) use ($search): void {
                $builder
                    ->where('slug', 'like', "%{$search}%")
                    ->orWhereHas('translations', fn ($q) => $q->where('name', 'like', "%{$search}%"));
            });
        }

        return ApiResponse::paginated(
            $query->paginate((int) $request->input('per_page', 25)),
            GenericAdminResource::class
        );
    }

    public function show(string $id): JsonResponse
    {
        $product = Product::query()
            ->with(['translations', 'variants.inventoryItem', 'images', 'category.translations'])
            ->where(function ($query) use ($id) {
                $query->where('slug', $id)->orWhere('public_id', $id);
            })
            ->firstOrFail();

        return ApiResponse::success(new GenericAdminResource($product));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->productRules());
        $product = $this->catalogue->createProduct($data);

        return ApiResponse::success(new GenericAdminResource($product), 'Product created.', 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $product = Product::query()->where('slug', $id)->orWhere('public_id', $id)->firstOrFail();
        $data = $request->validate($this->productRules(false));
        $record = $this->catalogue->updateProduct($product, $data);

        return ApiResponse::success(new GenericAdminResource($record), 'Product updated.');
    }

    public function storeVariant(Request $request, string $id): JsonResponse
    {
        $product = Product::query()->where('slug', $id)->orWhere('public_id', $id)->firstOrFail();
        $data = $request->validate([
            'sku' => ['required', 'string', 'max:100'],
            'label' => ['required', 'string', 'max:255'],
            'price' => ['required', 'numeric', 'min:0'],
            'compare_at_price' => ['nullable', 'numeric', 'min:0'],
            'volume_ml' => ['nullable', 'numeric', 'min:0'],
            'currency_code' => ['nullable', 'string', 'size:3', 'exists:currencies,code'],
            'is_active' => ['sometimes', 'boolean'],
            'inventory_item_id' => ['nullable', 'string', 'exists:inventory_items,public_id'],
        ]);

        $variant = $this->catalogue->upsertVariant($product, $data);

        return ApiResponse::success(new GenericAdminResource($variant), 'Variant saved.', 201);
    }

    public function storeImage(Request $request, string $id): JsonResponse
    {
        $product = Product::query()->where('slug', $id)->orWhere('public_id', $id)->firstOrFail();
        $data = $request->validate([
            'file' => ['required_without_all:url,path', 'file', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
            'url' => ['required_without_all:file,path', 'string', 'max:2000', 'not_regex:/\.svg(\?|#|$)/i'],
            'path' => ['required_without_all:file,url', 'string', 'max:2000', 'not_regex:/\.svg(\?|#|$)/i'],
            'alt_text' => ['nullable', 'string', 'max:255'],
            'is_primary' => ['sometimes', 'boolean'],
            'product_variant_id' => ['nullable', 'string'],
        ]);

        if ($request->hasFile('file')) {
            $path = $request->file('file')->store('products', 'public');
            $data['disk'] = 'public';
            $data['path'] = $path;
            unset($data['url'], $data['file']);
        }

        $image = $this->catalogue->addImage($product, $data);

        return ApiResponse::success(new GenericAdminResource($image), 'Image added.', 201);
    }

    /**
     * @return array<string, mixed>
     */
    private function productRules(bool $creating = true): array
    {
        return [
            'name' => [$creating ? 'required' : 'sometimes', 'string', 'max:255'],
            'short_description' => ['nullable', 'string'],
            'description' => ['nullable', 'string'],
            'locale' => ['nullable', 'string', 'max:10'],
            'category_id' => [$creating ? 'required' : 'sometimes'],
            'slug' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', 'in:draft,active,archived'],
            'is_featured' => ['sometimes', 'boolean'],
            'published_at' => ['nullable', 'date'],
            'sort_order' => ['sometimes', 'integer'],
            'palette' => ['nullable', 'array'],
            'variants' => ['nullable', 'array'],
            'variants.*.sku' => ['required_with:variants', 'string'],
            'variants.*.label' => ['required_with:variants', 'string'],
            'variants.*.price' => ['required_with:variants', 'numeric', 'min:0'],
            'variants.*.inventory_item_id' => ['nullable', 'string'],
            'images' => ['nullable', 'array'],
            'images.*.url' => ['nullable', 'string'],
            'images.*.path' => ['nullable', 'string'],
        ];
    }
}
