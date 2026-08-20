<?php

namespace Database\Seeders;

use App\Models\SiteSetting;
use Illuminate\Database\Seeder;

class SiteSettingsSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            ['key' => 'store_name', 'group_name' => 'store', 'value' => ['value' => 'NİLÜFER']],
            ['key' => 'contact_email', 'group_name' => 'store', 'value' => ['value' => env('MAIL_FROM_ADDRESS', 'atelier@nilufer.test')]],
            ['key' => 'contact_phone', 'group_name' => 'store', 'value' => ['value' => '+961']],
            ['key' => 'free_shipping_threshold_usd', 'group_name' => 'checkout', 'value' => ['amount' => 0]],
            ['key' => 'standard_shipping_usd', 'group_name' => 'checkout', 'value' => ['amount' => 0]],
            ['key' => 'gift_wrap_enabled', 'group_name' => 'checkout', 'value' => ['value' => true]],
            ['key' => 'gift_wrap_fee_usd', 'group_name' => 'checkout', 'value' => ['amount' => 8]],
        ];

        foreach ($settings as $setting) {
            SiteSetting::query()->updateOrCreate(
                ['key' => $setting['key']],
                ['group_name' => $setting['group_name'], 'value' => $setting['value']],
            );
        }
    }
}
