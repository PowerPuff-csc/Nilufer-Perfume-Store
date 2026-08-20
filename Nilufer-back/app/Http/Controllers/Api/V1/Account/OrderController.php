<?php

namespace App\Http\Controllers\Api\V1\Account;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $orders = $request->user()->orders()
            ->with('items')
            ->orderByDesc('placed_at')
            ->paginate(15);

        return ApiResponse::paginated($orders, OrderResource::class);
    }

    public function show(Request $request, string $publicId): JsonResponse
    {
        $order = $request->user()->orders()
            ->where('public_id', $publicId)
            ->with(['items', 'addresses'])
            ->firstOrFail();

        return ApiResponse::success(new OrderResource($order));
    }
}
