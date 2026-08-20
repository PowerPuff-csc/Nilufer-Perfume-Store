<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
            CurrencySeeder::class,
            UnitSeeder::class,
            CatalogueSeeder::class,
            SiteSettingsSeeder::class,
            StorefrontContentSeeder::class,
            ViralPerfumeSeeder::class,
        ]);
    }
}
