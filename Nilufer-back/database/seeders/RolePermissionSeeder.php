<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            ['name' => 'customer', 'label' => 'Customer', 'description' => 'Website customer account', 'is_system' => true],
            ['name' => 'owner', 'label' => 'Owner', 'description' => 'Business owner with full access', 'is_system' => true],
            ['name' => 'admin', 'label' => 'Administrator', 'description' => 'System administrator', 'is_system' => true],
            ['name' => 'accountant', 'label' => 'Accountant', 'description' => 'Financial operations staff', 'is_system' => true],
            ['name' => 'inventory_manager', 'label' => 'Inventory Manager', 'description' => 'Stock and warehouse staff', 'is_system' => true],
            ['name' => 'sales_staff', 'label' => 'Sales Staff', 'description' => 'Sales and order staff', 'is_system' => true],
        ];

        foreach ($roles as $role) {
            Role::query()->updateOrCreate(['name' => $role['name']], $role);
        }

        $permissions = [
            ['group' => 'users', 'items' => [
                ['name' => 'users.view', 'label' => 'View users'],
                ['name' => 'users.manage', 'label' => 'Manage users'],
            ]],
            ['group' => 'roles', 'items' => [
                ['name' => 'roles.view', 'label' => 'View roles'],
                ['name' => 'roles.manage', 'label' => 'Manage roles'],
            ]],
            ['group' => 'catalogue', 'items' => [
                ['name' => 'catalogue.view', 'label' => 'View catalogue'],
                ['name' => 'catalogue.manage', 'label' => 'Manage catalogue'],
            ]],
            ['group' => 'sales', 'items' => [
                ['name' => 'sales.view', 'label' => 'View sales'],
                ['name' => 'sales.manage', 'label' => 'Manage sales and orders'],
            ]],
            ['group' => 'purchases', 'items' => [
                ['name' => 'purchases.view', 'label' => 'View purchases'],
                ['name' => 'purchases.manage', 'label' => 'Manage purchases'],
            ]],
            ['group' => 'inventory', 'items' => [
                ['name' => 'inventory.view', 'label' => 'View inventory'],
                ['name' => 'inventory.manage', 'label' => 'Manage inventory'],
            ]],
            ['group' => 'production', 'items' => [
                ['name' => 'production.view', 'label' => 'View production'],
                ['name' => 'production.manage', 'label' => 'Manage production'],
            ]],
            ['group' => 'expenses', 'items' => [
                ['name' => 'expenses.view', 'label' => 'View expenses'],
                ['name' => 'expenses.manage', 'label' => 'Manage expenses'],
            ]],
            ['group' => 'reports', 'items' => [
                ['name' => 'reports.view', 'label' => 'View reports'],
            ]],
            ['group' => 'settings', 'items' => [
                ['name' => 'settings.view', 'label' => 'View settings'],
                ['name' => 'settings.manage', 'label' => 'Manage settings'],
            ]],
            ['group' => 'audit', 'items' => [
                ['name' => 'audit.view', 'label' => 'View audit logs'],
            ]],
            ['group' => 'leads', 'items' => [
                ['name' => 'leads.view', 'label' => 'View storefront leads'],
                ['name' => 'leads.manage', 'label' => 'Manage storefront leads'],
            ]],
        ];

        foreach ($permissions as $group) {
            foreach ($group['items'] as $item) {
                Permission::query()->updateOrCreate(
                    ['name' => $item['name']],
                    ['group_name' => $group['group'], 'label' => $item['label']]
                );
            }
        }

        $rolePermissions = [
            'owner' => Permission::pluck('name')->all(),

            'admin' => Permission::pluck('name')->all(),

            'accountant' => [
                'sales.view', 'purchases.view', 'expenses.view', 'expenses.manage',
                'reports.view', 'audit.view',
            ],

            'inventory_manager' => [
                'catalogue.view', 'inventory.view', 'inventory.manage',
                'purchases.view', 'purchases.manage', 'production.view', 'production.manage',
                'reports.view',
            ],

            'sales_staff' => [
                'catalogue.view', 'sales.view', 'sales.manage', 'inventory.view', 'reports.view',
                'leads.view', 'leads.manage',
            ],
        ];

        foreach ($rolePermissions as $roleName => $permissionNames) {
            $role = Role::where('name', $roleName)->first();

            if (! $role) {
                continue;
            }

            $ids = Permission::whereIn('name', $permissionNames)->pluck('id');

            $role->permissions()->sync($ids);
        }
    }
}