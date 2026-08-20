<?php

namespace Database\Seeders;

use App\Models\Unit;
use Illuminate\Database\Seeder;

class UnitSeeder extends Seeder
{
    public function run(): void
    {
        $units = [
            ['code' => 'pcs', 'name' => 'Pieces', 'type' => 'count', 'precision' => 0, 'is_active' => true],
            ['code' => 'ml', 'name' => 'Milliliters', 'type' => 'volume', 'precision' => 2, 'is_active' => true],
            ['code' => 'g', 'name' => 'Grams', 'type' => 'weight', 'precision' => 4, 'is_active' => true],
            ['code' => 'kg', 'name' => 'Kilograms', 'type' => 'weight', 'precision' => 4, 'is_active' => true],
            ['code' => 'l', 'name' => 'Liters', 'type' => 'volume', 'precision' => 4, 'is_active' => true],
        ];

        foreach ($units as $unit) {
            Unit::query()->updateOrCreate(['code' => $unit['code']], $unit);
        }
    }
}
