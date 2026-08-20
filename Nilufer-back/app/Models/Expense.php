<?php

namespace App\Models;

use App\Concerns\HasPublicId;
use App\Enums\ExpenseStatus;
use App\Enums\PaymentMethod;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'expense_number',
    'expense_category_id',
    'supplier_id',
    'expense_date',
    'description',
    'currency_code',
    'exchange_rate_to_base',
    'amount',
    'base_amount',
    'payment_method',
    'reference',
    'status',
    'created_by',
    'approved_by',
    'approved_at',
])]
class Expense extends Model
{
    use HasPublicId;

    public function category(): BelongsTo
    {
        return $this->belongsTo(ExpenseCategory::class, 'expense_category_id');
    }

    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(ExpenseAttachment::class);
    }

    public function getRouteKeyName(): string
    {
        return 'public_id';
    }

    protected function casts(): array
    {
        return [
            'status' => ExpenseStatus::class,
            'payment_method' => PaymentMethod::class,
            'expense_date' => 'date',
            'exchange_rate_to_base' => 'decimal:4',
            'amount' => 'decimal:4',
            'base_amount' => 'decimal:4',
            'approved_at' => 'datetime',
        ];
    }
}