<?php

namespace App\Services;

use App\Enums\ExpenseStatus;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class ExpenseService
{
    public function __construct(private AuditService $audit) {}

    public function recordAndPost(array $data, User $actor): Expense
    {
        return DB::transaction(function () use ($data, $actor) {
            $category = ExpenseCategory::query()
                ->whereKey($data['expense_category_id'])
                ->where('is_active', true)
                ->first();

            if (! $category) {
                throw new RuntimeException('Please choose an active expense category.');
            }

            $amount = (float) $data['amount'];
            $rate = (float) ($data['exchange_rate_to_base'] ?? 1);

            if ($amount <= 0) {
                throw new RuntimeException('Expense amount must be greater than zero.');
            }

            $expense = Expense::query()->create([
                'expense_number' => $this->generateExpenseNumber(),
                'expense_category_id' => $category->id,
                'expense_date' => $data['expense_date'],
                'description' => $data['description'],
                'currency_code' => $data['currency_code'],
                'exchange_rate_to_base' => number_format($rate, 4, '.', ''),
                'amount' => number_format($amount, 4, '.', ''),
                'base_amount' => number_format($amount * $rate, 4, '.', ''),
                'payment_method' => $data['payment_method'],
                'reference' => $data['reference'] ?? null,
                'status' => ExpenseStatus::Posted,
                'created_by' => $actor->id,
                'approved_by' => $actor->id,
                'approved_at' => now(),
            ]);

            $this->audit->log(
                'expense.posted',
                $expense,
                null,
                [
                    'expense_number' => $expense->expense_number,
                    'base_amount' => (float) $expense->base_amount,
                ],
                $actor->id
            );

            return $expense->fresh(['category']);
        });
    }

    public function post(Expense $expense, User $actor): Expense
    {
        if ($expense->status !== ExpenseStatus::Draft) {
            throw new RuntimeException('Only draft expenses can be posted.');
        }

        $expense->update([
            'status' => ExpenseStatus::Posted,
            'approved_by' => $actor->id,
            'approved_at' => now(),
        ]);

        $this->audit->log(
            'expense.posted',
            $expense,
            null,
            ['expense_number' => $expense->expense_number],
            $actor->id
        );

        return $expense->fresh(['category']);
    }

    public function void(Expense $expense, User $actor): Expense
    {
        if ($expense->status !== ExpenseStatus::Posted) {
            throw new RuntimeException('Only posted expenses can be voided.');
        }

        $expense->update(['status' => ExpenseStatus::Voided]);

        $this->audit->log(
            'expense.voided',
            $expense,
            null,
            ['expense_number' => $expense->expense_number],
            $actor->id
        );

        return $expense->fresh(['category']);
    }

    private function generateExpenseNumber(): string
    {
        return 'EXP-'.now()->format('Ymd').'-'.strtoupper(substr(uniqid(), -6));
    }
}