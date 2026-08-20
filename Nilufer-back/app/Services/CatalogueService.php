<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Collection;
use App\Models\InventoryItem;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CatalogueService
{
    public function createProduct(array $data): Product
    {
        return DB::transaction(function () use ($data) {
            $category = Category::query()
                ->where(function ($query) use ($data) {
                    $query->where('public_id', $data['category_id'])
                        ->orWhere('slug', $data['category_id']);
                    if (is_numeric($data['category_id'])) {
                        $query->orWhere('id', $data['category_id']);
                    }
                })
                ->firstOrFail();

            $product = Product::query()->create([
                'category_id' => $category->id,
                'slug' => $data['slug'] ?? Str::slug($data['name']),
                'status' => $data['status'] ?? 'draft',
                'is_featured' => (bool) ($data['is_featured'] ?? false),
                'published_at' => $data['published_at'] ?? null,
                'sort_order' => $data['sort_order'] ?? 0,
                'palette' => $data['palette'] ?? null,
            ]);

            $product->translations()->create([
                'locale' => $data['locale'] ?? 'en',
                'name' => $data['name'],
                'short_description' => $data['short_description'] ?? null,
                'description' => $data['description'] ?? null,
            ]);

            foreach ($data['variants'] ?? [] as $index => $variant) {
                $this->upsertVariant($product, $variant, $index);
            }

            foreach ($data['images'] ?? [] as $index => $image) {
                $this->addImage($product, $image, $index);
            }

            return $this->freshProduct($product);
        });
    }

    public function updateProduct(Product $product, array $data): Product
    {
        return DB::transaction(function () use ($product, $data) {
            $payload = array_filter([
                'slug' => $data['slug'] ?? null,
                'status' => $data['status'] ?? null,
                'is_featured' => array_key_exists('is_featured', $data) ? (bool) $data['is_featured'] : null,
                'published_at' => $data['published_at'] ?? null,
                'sort_order' => $data['sort_order'] ?? null,
            ], fn ($value) => $value !== null);

            if (! empty($data['category_id'])) {
                $category = Category::query()
                    ->where(function ($query) use ($data) {
                        $query->where('public_id', $data['category_id'])
                            ->orWhere('slug', $data['category_id']);
                        if (is_numeric($data['category_id'])) {
                            $query->orWhere('id', $data['category_id']);
                        }
                    })
                    ->first();

                if ($category) {
                    $payload['category_id'] = $category->id;
                }
            }

            if ($payload !== []) {
                $product->update($payload);
            }

            if (! empty($data['name']) || array_key_exists('short_description', $data)) {
                $product->translations()->updateOrCreate(
                    ['locale' => $data['locale'] ?? 'en'],
                    array_filter([
                        'name' => $data['name'] ?? null,
                        'short_description' => $data['short_description'] ?? null,
                        'description' => $data['description'] ?? null,
                    ], fn ($value) => $value !== null)
                );
            }

            foreach ($data['variants'] ?? [] as $index => $variant) {
                $this->upsertVariant($product, $variant, $index);
            }

            foreach ($data['images'] ?? [] as $index => $image) {
                $this->addImage($product, $image, $index);
            }

            return $this->freshProduct($product);
        });
    }

    public function upsertVariant(Product $product, array $data, int $sortOrder = 0): ProductVariant
    {
        $variant = isset($data['id'])
            ? $product->variants()->where('public_id', $data['id'])->first()
            : null;

        $payload = [
            'sku' => $data['sku'],
            'label' => $data['label'],
            'volume_ml' => $data['volume_ml'] ?? null,
            'price' => $data['price'],
            'compare_at_price' => $data['compare_at_price'] ?? null,
            'currency_code' => $data['currency_code'] ?? 'USD',
            'is_active' => $data['is_active'] ?? true,
            'sort_order' => $data['sort_order'] ?? $sortOrder,
        ];

        if ($variant) {
            $variant->update($payload);
        } else {
            $variant = $product->variants()->create($payload);
        }

        if (! empty($data['inventory_item_id'])) {
            InventoryItem::query()
                ->where('public_id', $data['inventory_item_id'])
                ->update(['product_variant_id' => $variant->id]);
        }

        return $variant->fresh(['inventoryItem']);
    }

    public function addImage(Product $product, array $data, int $sortOrder = 0): ProductImage
    {
        return $product->images()->create([
            'product_variant_id' => isset($data['product_variant_id'])
                ? ProductVariant::query()->where('public_id', $data['product_variant_id'])->value('id')
                : null,
            'disk' => $data['disk'] ?? 'url',
            'path' => $data['path'] ?? $data['url'],
            'alt_text' => $data['alt_text'] ?? $product->translations()->value('name'),
            'sort_order' => $data['sort_order'] ?? $sortOrder,
            'is_primary' => (bool) ($data['is_primary'] ?? false),
        ]);
    }

    public function saveCategory(array $data, ?Category $category = null): Category
    {
        $payload = [
            'slug' => $data['slug'] ?? Str::slug($data['name']),
            'parent_id' => $data['parent_id'] ?? null,
            'is_active' => $data['is_active'] ?? true,
            'sort_order' => $data['sort_order'] ?? 0,
        ];

        $category = $category
            ? tap($category)->update($payload)
            : Category::query()->create($payload);

        $category->translations()->updateOrCreate(
            ['locale' => $data['locale'] ?? 'en'],
            ['name' => $data['name'], 'description' => $data['description'] ?? null]
        );

        return $category->fresh(['translations']);
    }

    public function saveCollection(array $data, ?Collection $collection = null): Collection
    {
        $payload = [
            'slug' => $data['slug'] ?? Str::slug($data['name']),
            'is_active' => $data['is_active'] ?? true,
            'sort_order' => $data['sort_order'] ?? 0,
        ];

        $collection = $collection
            ? tap($collection)->update($payload)
            : Collection::query()->create($payload);

        $collection->translations()->updateOrCreate(
            ['locale' => $data['locale'] ?? 'en'],
            ['name' => $data['name'], 'description' => $data['description'] ?? null]
        );

        return $collection->fresh(['translations']);
    }

    private function freshProduct(Product $product): Product
    {
        return $product->fresh(['translations', 'variants.inventoryItem', 'images', 'category.translations']) ?? $product;
    }
}
