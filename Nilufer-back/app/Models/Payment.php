<?php

namespace App\Models;

use App\Concerns\HasPublicId;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'order_id',
    'payment_number',
    'method',
    'gateway',
    'status',
    'currency_code',
    'amount',
    'base_amount',
    'reference',
    'paid_at',
    'received_by',
])]
class Payment extends Model
{
    use HasPublicId;

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function receiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'received_by');
    }

    public function getRouteKeyName(): string
    {
        return 'public_id';
    }

    protected function casts(): array
    {
        return [
            'method' => PaymentMethod::class,
            'status' => PaymentStatus::class,
            'amount' => 'decimal:4',
            'base_amount' => 'decimal:4',
            'paid_at' => 'datetime',
        ];
    }
}
