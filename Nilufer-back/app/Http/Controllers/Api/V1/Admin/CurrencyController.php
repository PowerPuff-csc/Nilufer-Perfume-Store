<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Currency;
use App\Models\ExchangeRate;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CurrencyController extends Controller
{
    public function index(): JsonResponse
    {
        $currencies = Currency::query()
            ->where('is_active', true)
            ->orderByDesc('is_base')
            ->orderBy('code')
            ->get();

        return ApiResponse::success($currencies);
    }

    public function rates(Request $request): JsonResponse
    {
        $query = ExchangeRate::query()->orderByDesc('effective_at');

        if ($request->filled('currency_code')) {
            $query->where('currency_code', $request->input('currency_code'));
        }

        return ApiResponse::success($query->limit(100)->get());
    }
}
