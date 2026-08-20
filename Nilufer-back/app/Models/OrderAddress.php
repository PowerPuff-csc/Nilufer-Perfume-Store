<?php

namespace App\Models;

use App\Enums\AddressType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'order_id',
    'type',
    'recipient_name',
    'phone',
    'country',
    'governorate',
    'city',
    'area',
    'street',
    'building',
    'floor',
    'delivery_notes',
])]
class OrderAddress extends Model
{
    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    protected function casts(): array
    {
        return [
            'type' => AddressType::class,
        ];
    }
}
