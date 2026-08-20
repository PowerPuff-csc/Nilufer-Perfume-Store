<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['key', 'value', 'group_name'])]
class SiteSetting extends Model
{
    protected function casts(): array
    {
        return [
            'value' => 'array',
        ];
    }

    public function scopePublicKeys($query)
    {
        return $query->whereIn('key', [
            'store_name',
            'store_tagline',
            'contact_email',
            'contact_phone',
            'social_links',
            'announcement',
            'usd_lbp_rate',
            'gift_wrap_enabled',
            'gift_wrap_fee_usd',
            'free_shipping_threshold_usd',
        ]);
    }
}
