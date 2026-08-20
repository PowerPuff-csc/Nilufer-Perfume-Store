<?php

namespace Tests\Feature\Api;

use App\Models\Role;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerAuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
    }

    public function test_customer_can_register_and_access_me(): void
    {
        $response = $this->startSession()
            ->withHeaders(['Origin' => 'http://localhost:5173'])
            ->postJson('/api/v1/auth/register', [
                'name' => 'Test Customer',
                'email' => 'customer@example.com',
                'password' => 'password123',
            ]);

        $response->assertCreated();

        $user = \App\Models\User::where('email', 'customer@example.com')->firstOrFail();
        $this->actingAs($user)->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'customer@example.com');
    }

    public function test_customer_cannot_access_admin_dashboard(): void
    {
        $this->startSession()
            ->withHeaders(['Origin' => 'http://localhost:5173'])
            ->postJson('/api/v1/auth/register', [
                'name' => 'Test Customer',
                'email' => 'customer@example.com',
                'password' => 'password123',
            ]);

        $this->getJson('/api/v1/admin/dashboard')->assertForbidden();
    }

    public function test_forgot_password_does_not_reveal_accounts(): void
    {
        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'missing@example.com',
        ])->assertOk();
    }
}
