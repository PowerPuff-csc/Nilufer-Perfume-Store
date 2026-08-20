<?php

namespace Database\Seeders;

use App\Enums\ProductStatus;
use App\Models\Category;
use App\Models\FragranceNote;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;

class CatalogueSeeder extends Seeder
{
    public function run(): void
    {
        $category = Category::query()->firstOrCreate(
            ['slug' => 'fragrances'],
            [
                'is_active' => true,
                'sort_order' => 1,
            ],
        );

        $category->translations()->firstOrCreate(
            ['locale' => 'en'],
            ['name' => 'Fragrances', 'description' => 'The NİLÜFER atelier selection.'],
        );

        $notes = [
            ['white-lily', 'White lily', 'floral'],
            ['damask-rose', 'Damask rose', 'floral'],
            ['peony', 'Peony', 'floral'],
            ['soft-musk', 'Soft musk', 'musk'],
            ['bergamot', 'Bergamot', 'citrus'],
            ['cedar', 'Cedar', 'woody'],
            ['warm-amber', 'Warm amber', 'oriental'],
            ['neroli', 'Neroli', 'citrus'],
            ['orange-blossom', 'Orange blossom', 'floral'],
            ['white-musk', 'White musk', 'musk'],
            ['green-fig', 'Green fig', 'fruity'],
            ['iris', 'Iris', 'floral'],
            ['sandalwood', 'Sandalwood', 'woody'],
        ];

        $noteModels = [];
        foreach ($notes as [$slug, $name, $family]) {
            $noteModels[$slug] = FragranceNote::query()->firstOrCreate(
                ['slug' => $slug],
                ['name' => $name, 'family' => $family, 'is_active' => true],
            );
        }

        $products = [
            [
                'slug' => 'bella-donna',
                'sort' => 1,
                'name' => 'Bella Donna',
                'subtitle' => 'A luminous floral for the evening.',
                'description' => 'White lily and damask rose, held close to the skin with a soft musk warmth.',
                'price' => 186,
                'notes' => [
                    'top' => ['white-lily'],
                    'heart' => ['damask-rose', 'peony'],
                    'base' => ['soft-musk'],
                ],
            ],
            [
                'slug' => 'eterna',
                'sort' => 2,
                'name' => 'Eterna',
                'subtitle' => 'Amber, cedar, and quiet depth.',
                'description' => 'A darker composition of bergamot, cedar, and warm amber — made to linger.',
                'price' => 198,
                'notes' => [
                    'top' => ['bergamot'],
                    'heart' => ['cedar'],
                    'base' => ['warm-amber'],
                ],
            ],
            [
                'slug' => 'nerolli',
                'sort' => 3,
                'name' => 'Nerolli',
                'subtitle' => 'Neroli, light, and clean air.',
                'description' => 'Neroli and orange blossom over white musk — bright, sheer, and quietly radiant.',
                'price' => 176,
                'notes' => [
                    'top' => ['neroli'],
                    'heart' => ['orange-blossom'],
                    'base' => ['white-musk'],
                ],
            ],
            [
                'slug' => 'amaranta',
                'sort' => 4,
                'name' => 'Amaranta',
                'subtitle' => 'Fig, iris, and a soft wood.',
                'description' => 'Green fig and iris, grounded in sandalwood — an intimate, unforgettable trail.',
                'price' => 192,
                'notes' => [
                    'top' => ['green-fig'],
                    'heart' => ['iris'],
                    'base' => ['sandalwood'],
                ],
            ],
        ];

        foreach ($products as $item) {
            $product = Product::query()->firstOrCreate(
                ['slug' => $item['slug']],
                [
                    'category_id' => $category->id,
                    'status' => ProductStatus::Active,
                    'is_featured' => true,
                    'published_at' => now(),
                    'sort_order' => $item['sort'],
                ],
            );

            $product->forceFill([
                'category_id' => $category->id,
                'status' => ProductStatus::Active,
                'is_featured' => true,
                'published_at' => $product->published_at ?? now(),
                'sort_order' => $item['sort'],
            ])->save();

            $product->translations()->updateOrCreate(
                ['locale' => 'en'],
                [
                    'name' => $item['name'],
                    'short_description' => $item['subtitle'],
                    'description' => $item['description'],
                    'ingredients_text' => null,
                    'usage_text' => 'Apply to pulse points and let the composition unfold.',
                    'meta_title' => $item['name'].' · NİLÜFER',
                    'meta_description' => $item['subtitle'],
                ],
            );

            $product->variants()->updateOrCreate(
                ['sku' => 'NL-'.strtoupper($item['slug']).'-50'],
                [
                    'label' => '50 ml',
                    'volume_ml' => 50,
                    'price' => $item['price'],
                    'currency_code' => 'USD',
                    'is_active' => true,
                    'sort_order' => 1,
                ],
            );

            $this->seedProductImage($product, $item['slug'], $item['name']);

            $sort = 0;
            foreach ($item['notes'] as $stage => $slugs) {
                foreach ($slugs as $noteSlug) {
                    $product->fragranceNotes()->syncWithoutDetaching([
                        $noteModels[$noteSlug]->id => [
                            'stage' => $stage,
                            'sort_order' => $sort,
                        ],
                    ]);
                    $sort++;
                }
            }
        }
    }

    private function seedProductImage(Product $product, string $slug, string $name): void
    {
        $source = dirname(base_path()).DIRECTORY_SEPARATOR.'nilufer-cinematic-v2'.DIRECTORY_SEPARATOR.'public'.DIRECTORY_SEPARATOR.'images'.DIRECTORY_SEPARATOR.$slug.'.png';
        if (! File::exists($source)) {
            return;
        }

        $path = 'catalogue/'.$slug.'.png';
        Storage::disk('public')->put($path, File::get($source));

        $product->images()->updateOrCreate(
            ['path' => $path, 'disk' => 'public'],
            [
                'alt_text' => $name,
                'sort_order' => 1,
                'is_primary' => true,
            ],
        );
    }
}
