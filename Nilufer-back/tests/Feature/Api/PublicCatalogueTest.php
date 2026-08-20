<?php

namespace Tests\Feature\Api;

use App\Enums\ProductStatus;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductTranslation;
use Database\Seeders\CurrencySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicCatalogueTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CurrencySeeder::class);
    }

    public function test_unpublished_products_are_hidden(): void
    {
        $category = Category::create(['slug' => 'test-cat', 'is_active' => true]);

        $draft = Product::create([
            'category_id' => $category->id,
            'slug' => 'draft-perfume',
            'status' => ProductStatus::Draft,
        ]);
        ProductTranslation::create([
            'product_id' => $draft->id,
            'locale' => 'en',
            'name' => 'Draft Perfume',
        ]);

        $this->getJson('/api/v1/products/draft-perfume')->assertNotFound();
    }

    public function test_public_product_never_exposes_cost_fields(): void
    {
        $category = Category::create(['slug' => 'test-cat', 'is_active' => true]);

        $product = Product::create([
            'category_id' => $category->id,
            'slug' => 'active-perfume',
            'status' => ProductStatus::Active,
            'published_at' => now()->subDay(),
        ]);
        ProductTranslation::create([
            'product_id' => $product->id,
            'locale' => 'en',
            'name' => 'Active Perfume',
            'short_description' => 'Subtitle',
        ]);

        $response = $this->getJson('/api/v1/products/active-perfume');

        $response->assertOk();
        $json = json_encode($response->json());
        $this->assertStringNotContainsString('cost', strtolower($json));
        $this->assertStringNotContainsString('unit_cost', strtolower($json));
    }
}
