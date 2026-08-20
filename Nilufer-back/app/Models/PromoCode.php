<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'code',
    'type',
    'amount',
    'min_subtotal',
    'max_uses',
    'used_count',
    'is_active',
    'starts_at',
    'ends_at',
])]
class PromoCode extends Model
{
    protected function casts(): array
    {
        return [
            'amount' => 'decimal:4',
            'min_subtotal' => 'decimal:4',
            'is_active' => 'boolean',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    public function isUsable(float $subtotal): bool
    {
        if (! $this->is_active) {
            return false;
        }

        if ($this->starts_at && $this->starts_at->isFuture()) {
            return false;
        }

        if ($this->ends_at && $this->ends_at->isPast()) {
            return false;
        }

        if ($this->max_uses !== null && $this->used_count >= $this->max_uses) {
            return false;
        }

        return $subtotal + 0.0001 >= (float) $this->min_subtotal;
    }

    public function discountFor(float $subtotal): float
    {
        if (! $this->isUsable($subtotal)) {
            return 0;
        }

        $amount = (float) $this->amount;

        if ($this->type === 'percent') {
            return round($subtotal * ($amount / 100), 4);
        }

        return min($subtotal, $amount);
    }
}
