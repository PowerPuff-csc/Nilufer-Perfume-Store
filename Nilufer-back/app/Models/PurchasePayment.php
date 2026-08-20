<?php

namespace App\Models;

use App\Concerns\HasPublicId;
use App\Enums\PaymentMethod;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'purchase_order_id',
    'amount',
    'base_amount',
    'currency_code',
    'method',
    'reference',
    'paid_at',
    'created_by',
])]
class PurchasePayment extends Model
{
    use HasPublicId;

    /**
     * @return BelongsTo<PurchaseOrder, $this>
     */
    public function purchaseOrder(): BelongsTo
    {
        return $this->belongsTo(PurchaseOrder::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function getRouteKeyName(): string
    {
        return 'public_id';
    }

    protected function casts(): array
    {
        return [
            'method' => PaymentMethod::class,
            'amount' => 'decimal:4',
            'base_amount' => 'decimal:4',
            'paid_at' => 'datetime',
        ];
    }
}
