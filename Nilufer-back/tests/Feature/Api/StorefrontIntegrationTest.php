<?php

namespace Tests\Feature\Api;

use App\Models\CustomFragranceRequest;
use App\Models\OrderItem;
use Database\Seeders\CatalogueSeeder;
use Database\Seeders\CurrencySeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\SiteSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class StorefrontIntegrationTest extends TestCase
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
        ]);
    }

    public function test_customer_can_place_order_with_snapshot_columns(): void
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

        $variantId = \App\Models\ProductVariant::query()->firstOrFail()->public_id;

        $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variantId,
            'quantity' => 1,
        ])->assertOk();

        $address = $this->postJson('/api/v1/account/addresses', [
            'label' => 'Home',
            'recipient_name' => 'Lina Khoury',
            'phone' => '+96170000000',
            'country' => 'Lebanon',
            'governorate' => 'Beirut',
            'city' => 'Beirut',
            'area' => 'Achrafieh',
            'street' => 'Gouraud',
            'building' => '12',
            'is_default' => true,
        ])->assertCreated()->json('data');

        $quote = $this->postJson('/api/v1/checkout/quote')->assertOk()->json('data');
        $this->assertSame('cash_on_delivery', $quote['payment_method']);

        $order = $this->postJson('/api/v1/orders', [
            'shipping_address_id' => (int) $address['id'],
            'customer_notes' => 'Leave with the concierge.',
        ])->assertCreated()->json('data');

        $this->assertNotEmpty($order['order_number']);
        $this->assertNotEmpty($order['items'][0]['sku']);
        $this->assertNotEmpty($order['items'][0]['product_name']);

        $item = OrderItem::query()->firstOrFail();
        $this->assertNotEmpty($item->sku_snapshot);
        $this->assertNotEmpty($item->product_name_snapshot);
        $this->assertNotEmpty($item->variant_name_snapshot);
    }

    public function test_custom_fragrance_request_is_stored(): void
    {
        Mail::fake();

        $this->postJson('/api/v1/custom-fragrances', [
            'name' => 'Fatima',
            'recipient' => 'her',
            'topNotes' => ['rose'],
            'heartNotes' => ['jasmine'],
            'baseNotes' => ['musk'],
            'intensity' => 'balanced',
            'bottleOptions' => [
                'liquidTone' => 'rose',
                'labelTone' => 'cream',
                'accentTone' => 'gold',
            ],
        ])->assertCreated();

        $this->assertDatabaseHas('custom_fragrance_requests', [
            'name' => 'Fatima',
            'intensity' => 'balanced',
        ]);
        $this->assertSame(1, CustomFragranceRequest::query()->count());
    }

    public function test_contact_message_is_stored(): void
    {
        Mail::fake();

        $this->postJson('/api/v1/contact', [
            'name' => 'Maya',
            'email' => 'maya@example.com',
            'phone' => '+961',
            'subject' => 'Gifting',
            'message' => 'I would like to send a bottle to Beirut.',
        ])->assertCreated();

        $this->assertDatabaseHas('contact_messages', [
            'email' => 'maya@example.com',
            'subject' => 'Gifting',
            'status' => 'new',
        ]);
    }

    public function test_scent_quiz_returns_a_recommendation(): void
    {
        Mail::fake();

        $response = $this->withHeaders(['Origin' => 'http://localhost:5173'])->postJson('/api/v1/scent-quiz', [
            'answers' => [
                'moment' => 'soft',
                'world' => 'soft',
                'signature' => 'soft',
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.recommendation.slug', 'bella-donna');
    }
}
