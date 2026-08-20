<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Services\ReportService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function __construct(private ReportService $reports) {}

    public function sales(Request $request): JsonResponse
    {
        return ApiResponse::success($this->reports->sales($request->all()));
    }

    public function purchases(Request $request): JsonResponse
    {
        return ApiResponse::success($this->reports->purchases($request->all()));
    }

    public function expenses(Request $request): JsonResponse
    {
        return ApiResponse::success($this->reports->expenses($request->all()));
    }

    public function grossProfit(Request $request): JsonResponse
    {
        return ApiResponse::success($this->reports->grossProfit($request->all()));
    }

    public function netProfit(Request $request): JsonResponse
    {
        return ApiResponse::success($this->reports->netProfit($request->all()));
    }

    public function inventoryValuation(): JsonResponse
    {
        return ApiResponse::success($this->reports->inventoryValuation());
    }

    public function lowStock(): JsonResponse
    {
        return ApiResponse::success($this->reports->lowStock());
    }

    public function stockMovements(Request $request): JsonResponse
    {
        return ApiResponse::success($this->reports->stockMovements($request->all()));
    }
}
