<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'currency_code',
    'base_currency_code',
    'rate',
    'effective_at',
    'source',
])]
class ExchangeRate extends Model
{
    /**
     * @return BelongsTo<Currency, $this>
     */
    public function currency(): BelongsTo
    {
        return $this->belongsTo(Currency::class, 'currency_code');
    }

    /**
     * @return BelongsTo<Currency, $this>
     */
    public function baseCurrency(): BelongsTo
    {
        return $this->belongsTo(Currency::class, 'base_currency_code');
    }

    protected function casts(): array
    {
        return [
            'rate' => 'decimal:4',
            'effective_at' => 'datetime',
        ];
    }
}
