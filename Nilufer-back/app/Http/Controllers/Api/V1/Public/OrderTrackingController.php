<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Services\OrderTrackingService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderTrackingController extends Controller
{
    public function __construct(private OrderTrackingService $tracking) {}

    public function track(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'order_number' => ['required_without:public_id', 'nullable', 'string', 'max:40'],
            'public_id' => ['required_without:order_number', 'nullable', 'string', 'max:40'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'website' => ['nullable', 'string', 'max:0'],
        ]);

        $result = $this->tracking->track(
            orderNumber: $validated['order_number'] ?? null,
            publicId: $validated['public_id'] ?? null,
            email: $validated['email'] ?? null,
            phone: $validated['phone'] ?? null,
        );

        if ($result === null) {
            return ApiResponse::error('Order not found or credentials do not match.', 404);
        }

        return ApiResponse::success($result);
    }
}
