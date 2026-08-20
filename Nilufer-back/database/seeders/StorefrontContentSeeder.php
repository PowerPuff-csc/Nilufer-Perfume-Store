<?php

namespace Database\Seeders;

use App\Models\PromoCode;
use Illuminate\Database\Seeder;

class StorefrontContentSeeder extends Seeder
{
    public function run(): void
    {
        PromoCode::query()->updateOrCreate(
            ['code' => 'WELCOME10'],
            [
                'type' => 'percent',
                'amount' => 10,
                'min_subtotal' => 0,
                'max_uses' => null,
                'is_active' => true,
            ],
        );
    }
}
