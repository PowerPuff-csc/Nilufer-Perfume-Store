<?php

namespace Tests\Feature\Api;

use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Services\PaymentGatewayService;
use Database\Seeders\CatalogueSeeder;
use Database\Seeders\CurrencySeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SiteSettingsSeeder;
use Database\Seeders\StorefrontContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CheckoutPaymentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([
            RolePermissionSeeder::class,
            CurrencySeeder::class,
            CatalogueSeeder::class,
            SiteSettingsSeeder::class,
            StorefrontContentSeeder::class,
        ]);
    }

    public function test_quote_offers_cash_on_delivery_only(): void
    {
        $this->registerCustomer();

        $variantId = \App\Models\ProductVariant::query()->firstOrFail()->public_id;
        $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variantId,
            'quantity' => 1,
        ])->assertOk();

        $quote = $this->postJson('/api/v1/checkout/quote', [
            'gift_wrap' => true,
            'promo_code' => 'WELCOME10',
        ])->assertOk()->json('data');

        $this->assertSame('cash_on_delivery', $quote['payment_method']);
        $this->assertTrue($quote['gift_wrap_enabled']);
        $this->assertGreaterThan(0, $quote['gift_wrap_fee']);
        $this->assertSame('WELCOME10', $quote['promo_code']);
        $this->assertSame(['cash_on_delivery'], collect($quote['payment_methods'])->pluck('id')->all());
        $this->assertTrue(collect($quote['payment_methods'])->firstWhere('id', 'cash_on_delivery')['enabled']);
    }

    public function test_guest_can_place_cod_order(): void
    {
        $this->startSession();
        $this->withHeaders(['Origin' => 'http://localhost:5173']);

        $variantId = \App\Models\ProductVariant::query()->firstOrFail()->public_id;
        $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variantId,
            'quantity' => 1,
        ])->assertOk();

        $order = $this->postJson('/api/v1/orders', [
            'customer_name' => 'Maya Guest',
            'customer_email' => 'maya@example.com',
            'customer_phone' => '+96170000001',
            'payment_method' => 'cash_on_delivery',
            'gift_wrap' => true,
            'gift_note' => 'For you.',
            'items' => [
                ['product_variant_id' => $variantId, 'quantity' => 1],
            ],
            'shipping' => [
                'recipient_name' => 'Maya Guest',
                'phone' => '+96170000001',
                'country' => 'Lebanon',
                'governorate' => 'Beirut',
                'city' => 'Beirut',
                'area' => 'Hamra',
                'street' => 'Hamra Street',
                'building' => '7',
            ],
        ])->assertCreated()->json('data');

        $this->assertSame('cash_on_delivery', $order['payment_method']);
        $this->assertTrue($order['gift_wrap']);
        $this->assertArrayNotHasKey('redirect_url', $order);
    }

    public function test_idempotency_key_is_scoped_to_the_placing_cart(): void
    {
        $this->registerCustomer();
        $variantId = \App\Models\ProductVariant::query()->firstOrFail()->public_id;
        $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variantId,
            'quantity' => 1,
        ])->assertOk();

        $payload = [
            'idempotency_key' => 'shared-key',
            'shipping' => [
                'recipient_name' => 'Lina Khoury',
                'phone' => '+96170000000',
                'country' => 'Lebanon',
                'governorate' => 'Beirut',
                'city' => 'Beirut',
                'area' => 'Achrafieh',
                'street' => 'Gouraud',
                'building' => '12',
            ],
        ];

        $first = $this->postJson('/api/v1/orders', $payload)->assertCreated()->json('data');
        $again = $this->postJson('/api/v1/orders', $payload)->assertCreated()->json('data');
        $this->assertSame($first['id'], $again['id']);

        $this->postJson('/api/v1/auth/logout')->assertOk();

        $otherUser = \App\Models\User::query()->create([
            'name' => 'Other Shopper',
            'email' => 'other@example.com',
            'phone' => '+96170000099',
            'password' => bcrypt('password123'),
            'role_id' => \App\Models\Role::query()->where('name', 'customer')->value('id'),
            'is_active' => true,
        ]);
        $this->actingAs($otherUser);
        $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variantId,
            'quantity' => 1,
        ])->assertOk();

        $other = $this->postJson('/api/v1/orders', $payload)->assertCreated()->json('data');
        $this->assertNotSame($first['id'], $other['id']);
        $this->assertSame('Other Shopper', $other['customer_name']);
    }

    public function test_online_payment_methods_are_rejected(): void
    {
        $this->registerCustomer();
        $variantId = \App\Models\ProductVariant::query()->firstOrFail()->public_id;
        $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variantId,
            'quantity' => 1,
        ])->assertOk();

        $this->postJson('/api/v1/orders', [
            'payment_method' => 'stripe',
            'shipping' => [
                'recipient_name' => 'Lina Khoury',
                'phone' => '+96170000000',
                'country' => 'Lebanon',
                'governorate' => 'Beirut',
                'city' => 'Beirut',
                'area' => 'Achrafieh',
                'street' => 'Gouraud',
                'building' => '12',
            ],
        ])->assertStatus(422);

        $this->postJson('/api/v1/checkout/pay', [
            'order_id' => 'not-used',
        ])->assertNotFound();
    }

    public function test_staff_can_mark_an_order_paid_after_delivery(): void
    {
        $this->registerCustomer();
        $variantId = \App\Models\ProductVariant::query()->firstOrFail()->public_id;
        $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variantId,
            'quantity' => 1,
        ])->assertOk();

        $order = $this->postJson('/api/v1/orders', [
            'shipping' => [
                'recipient_name' => 'Lina Khoury',
                'phone' => '+96170000000',
                'country' => 'Lebanon',
                'governorate' => 'Beirut',
                'city' => 'Beirut',
                'area' => 'Achrafieh',
                'street' => 'Gouraud',
                'building' => '12',
            ],
        ])->assertCreated()->json('data');

        $record = Order::query()->where('public_id', $order['id'])->firstOrFail();
        app(PaymentGatewayService::class)->markPaid($record, PaymentMethod::CashOnDelivery, 'cod-collected');

        $this->assertSame(PaymentStatus::Paid, $record->fresh()->payment_status);
    }

    public function test_search_returns_products_and_viral_perfumes(): void
    {
        $this->getJson('/api/v1/search?q=bloom')
            ->assertOk()
            ->assertJsonStructure(['data' => ['products', 'viralPerfumes']]);
    }

    private function registerCustomer(): void
    {
        $this->startSession()
            ->withHeaders(['Origin' => 'http://localhost:5173'])
            ->postJson('/api/v1/auth/register', [
                'name' => 'Lina Khoury',
                'email' => 'lina@example.com',
                'password' => 'password123',
                'phone' => '+96170000000',
            ])
            ->assertCreated();

        $user = \App\Models\User::query()->where('email', 'lina@example.com')->firstOrFail();
        $this->actingAs($user);
    }
}
