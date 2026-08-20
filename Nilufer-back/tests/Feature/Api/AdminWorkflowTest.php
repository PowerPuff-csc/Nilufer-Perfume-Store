<?php

namespace Tests\Feature\Api;

use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\InventoryItem;
use App\Models\Role;
use App\Models\Supplier;
use App\Models\Unit;
use App\Models\User;
use App\Models\Warehouse;
use Database\Seeders\CurrencySeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\UnitSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private string $token;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([
            RolePermissionSeeder::class,
            CurrencySeeder::class,
            UnitSeeder::class,
        ]);

        $ownerRole = Role::query()->where('name', 'owner')->firstOrFail();
        $this->owner = User::factory()->create([
            'role_id' => $ownerRole->id,
            'is_active' => true,
            'email' => 'owner@nilufer.test',
        ]);
        $this->token = $this->owner->createToken('desktop-admin', ['admin:*'])->plainTextToken;
    }

    public function test_admin_me_includes_permissions(): void
    {
        $this->withToken($this->token)
            ->getJson('/api/v1/admin/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'owner@nilufer.test')
            ->assertJsonStructure(['data' => ['permissions']]);
    }

    public function test_dashboard_includes_financial_kpis(): void
    {
        $this->withToken($this->token)
            ->getJson('/api/v1/admin/dashboard')
            ->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'sales_today',
                    'pending_orders',
                    'low_stock_count',
                    'monthly_expenses',
                    'inventory_value',
                    'net_profit',
                ],
            ]);
    }

    public function test_posted_expense_cannot_be_hard_deleted(): void
    {
        $category = ExpenseCategory::query()->create([
            'name' => 'Marketing',
            'is_active' => true,
        ]);

        $create = $this->withToken($this->token)
            ->postJson('/api/v1/admin/expenses/direct', [
                'expense_category_id' => $category->id,
                'expense_date' => now()->toDateString(),
                'description' => 'Campaign',
                'amount' => 25,
                'currency_code' => 'USD',
                'payment_method' => 'cash',
            ])
            ->assertCreated();

        $expenseId = $create->json('data.id');

        $this->withToken($this->token)
            ->deleteJson("/api/v1/admin/expenses/{$expenseId}")
            ->assertStatus(409);

        $this->assertSame('posted', Expense::query()->first()?->status->value);
    }

    public function test_purchase_order_can_be_received_into_stock(): void
    {
        $unit = Unit::query()->where('code', 'pcs')->firstOrFail();
        $warehouse = Warehouse::query()->create([
            'code' => 'MAIN',
            'name' => 'Main warehouse',
            'is_active' => true,
        ]);
        $supplier = Supplier::query()->create([
            'supplier_code' => 'SUP-1',
            'name' => 'Glass Co',
            'is_active' => true,
        ]);
        $item = InventoryItem::query()->create([
            'sku' => 'BTL-50',
            'name' => '50ml bottle',
            'type' => 'bottle',
            'unit_id' => $unit->id,
            'minimum_stock' => 0,
            'is_active' => true,
        ]);

        $order = $this->withToken($this->token)
            ->postJson('/api/v1/admin/purchase-orders', [
                'supplier_id' => $supplier->public_id,
                'currency_code' => 'USD',
                'items' => [[
                    'inventory_item_id' => $item->public_id,
                    'ordered_quantity' => 10,
                    'unit_cost' => 2.5,
                ]],
            ])
            ->assertCreated()
            ->json('data');

        $this->withToken($this->token)
            ->postJson("/api/v1/admin/purchase-orders/{$order['id']}/approve")
            ->assertOk();

        $poItemId = $order['items'][0]['id'];

        $receipt = $this->withToken($this->token)
            ->postJson('/api/v1/admin/purchase-receipts', [
                'purchase_order_id' => $order['id'],
                'warehouse_id' => $warehouse->id,
                'items' => [[
                    'purchase_order_item_id' => $poItemId,
                    'quantity' => 10,
                    'unit_cost' => 2.5,
                ]],
            ])
            ->assertCreated()
            ->json('data');

        $this->withToken($this->token)
            ->postJson("/api/v1/admin/purchase-receipts/{$receipt['id']}/post")
            ->assertOk();

        $this->assertDatabaseHas('stock_balances', [
            'inventory_item_id' => $item->id,
            'warehouse_id' => $warehouse->id,
        ]);
    }

    public function test_permissions_endpoint_is_available(): void
    {
        $this->withToken($this->token)
            ->getJson('/api/v1/admin/permissions')
            ->assertOk()
            ->assertJsonStructure(['data']);
    }
}
