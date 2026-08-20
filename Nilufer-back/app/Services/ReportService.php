<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class ReportService
{
    public function sales(array $filters): array
    {
        $query = DB::table('orders')
            ->whereIn('status', ['completed', 'delivered'])
            ->whereNull('cancelled_at');

        $this->applyDateFilter($query, $filters, 'placed_at');
        $this->applySourceFilter($query, $filters);

        return [
            'net_sales' => (float) $query->sum('grand_total'),
            'order_count' => (int) $query->count(),
        ];
    }

    public function purchases(array $filters): array
    {
        $query = DB::table('purchase_orders')
            ->whereIn('status', ['received', 'partially_received']);

        $this->applyDateFilter($query, $filters, 'order_date');

        return [
            'purchase_total' => (float) $query->sum('grand_total'),
            'purchase_count' => (int) $query->count(),
        ];
    }

    public function expenses(array $filters): array
    {
        $query = DB::table('expenses')->where('status', 'posted');
        $this->applyDateFilter($query, $filters, 'expense_date');

        return [
            'expense_total' => (float) $query->sum('amount'),
            'expense_count' => (int) $query->count(),
        ];
    }

    public function grossProfit(array $filters): array
    {
        $sales = $this->sales($filters);

        $cogsQuery = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->whereIn('orders.status', ['completed', 'delivered']);

        $this->applyDateFilter($cogsQuery, $filters, 'orders.placed_at');

        $cogs = (float) DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->whereIn('orders.status', ['completed', 'delivered'])
            ->when(! empty($filters['date_from']), fn ($q) => $q->where('orders.placed_at', '>=', $filters['date_from']))
            ->when(! empty($filters['date_to']), fn ($q) => $q->where('orders.placed_at', '<=', $filters['date_to']))
            ->sum(DB::raw('order_items.unit_cost_snapshot * order_items.quantity'));

        return [
            'net_sales' => $sales['net_sales'],
            'cogs' => $cogs,
            'gross_profit' => $sales['net_sales'] - $cogs,
        ];
    }

    public function netProfit(array $filters): array
    {
        $gross = $this->grossProfit($filters);
        $expenses = $this->expenses($filters);

        return [
            ...$gross,
            'operating_expenses' => $expenses['expense_total'],
            'net_profit' => $gross['gross_profit'] - $expenses['expense_total'],
        ];
    }

    public function inventoryValuation(): array
    {
        $rows = DB::table('stock_balances')
            ->join('inventory_items', 'inventory_items.id', '=', 'stock_balances.inventory_item_id')
            ->select([
                'inventory_items.public_id',
                'inventory_items.name',
                'stock_balances.quantity',
                'stock_balances.average_unit_cost',
                DB::raw('stock_balances.quantity * stock_balances.average_unit_cost as valuation'),
            ])
            ->get();

        return [
            'total_valuation' => (float) $rows->sum('valuation'),
            'items' => $rows,
        ];
    }

    public function lowStock(): array
    {
        $rows = DB::table('stock_balances')
            ->join('inventory_items', 'inventory_items.id', '=', 'stock_balances.inventory_item_id')
            ->whereColumn('stock_balances.quantity', '<=', 'inventory_items.minimum_stock')
            ->select([
                'inventory_items.public_id',
                'inventory_items.name',
                'inventory_items.minimum_stock',
                'stock_balances.quantity',
            ])
            ->get();

        return ['items' => $rows];
    }

    public function stockMovements(array $filters): array
    {
        $query = DB::table('stock_transactions')
            ->where('status', 'posted');

        $this->applyDateFilter($query, $filters, 'transaction_date');

        return [
            'movements' => $query->orderByDesc('transaction_date')->limit(500)->get(),
        ];
    }

    public function dashboard(): array
    {
        $today = today()->toDateString();
        $monthStart = now()->startOfMonth()->toDateString();
        $monthEnd = now()->toDateString();
        $monthFilters = ['date_from' => $monthStart, 'date_to' => $monthEnd];

        $valuation = $this->inventoryValuation();
        $profit = $this->netProfit($monthFilters);
        $lowStock = $this->lowStock();

        return [
            'sales_today' => (float) DB::table('orders')
                ->whereDate('placed_at', $today)
                ->whereIn('status', ['completed', 'delivered'])
                ->sum('grand_total'),
            'pending_orders' => (int) DB::table('orders')->where('status', 'pending')->count(),
            'low_stock_count' => count($lowStock['items']),
            'monthly_expenses' => $this->expenses($monthFilters)['expense_total'],
            'inventory_value' => $valuation['total_valuation'],
            'net_profit' => $profit['net_profit'],
            'gross_profit' => $profit['gross_profit'],
            'cogs' => $profit['cogs'],
            'operating_expenses' => $profit['operating_expenses'],
            'low_stock_items' => $lowStock['items']->take(8)->values(),
        ];
    }

    private function applyDateFilter($query, array $filters, string $column): void
    {
        if (! empty($filters['date_from'])) {
            $query->where($column, '>=', $filters['date_from']);
        }
        if (! empty($filters['date_to'])) {
            $query->where($column, '<=', $filters['date_to']);
        }
    }

    private function applySourceFilter($query, array $filters): void
    {
        if (! empty($filters['source'])) {
            $query->where('source', $filters['source']);
        }
    }
}
