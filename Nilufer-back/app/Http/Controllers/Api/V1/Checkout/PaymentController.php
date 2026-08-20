<?php

namespace App\Http\Controllers\Api\V1\Checkout;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\PaymentGatewayService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class PaymentController extends Controller
{
    public function __construct(private PaymentGatewayService $payments) {}

    public function pay(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'order_id' => ['required', 'string'],
        ]);

        $order = Order::query()
            ->where('public_id', $validated['order_id'])
            ->firstOrFail();

        if ($request->user() && $order->user_id && $order->user_id !== $request->user()->id) {
            abort(404);
        }

        try {
            $checkout = $this->payments->startOnlinePayment($order);
        } catch (RuntimeException $exception) {
            return ApiResponse::error($exception->getMessage(), 422);
        }

        return ApiResponse::success([
            ...(new OrderResource($order->fresh(['items', 'addresses'])))->resolve(),
            'redirect_url' => $checkout['redirect_url'],
        ]);
    }
}
