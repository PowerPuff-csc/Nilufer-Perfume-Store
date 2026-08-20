<?php

namespace App\Http\Controllers\Api\V1\Checkout;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Services\CartService;
use App\Services\CheckoutService;
use App\Services\OrderMailService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CheckoutController extends Controller
{
    public function __construct(
        private CartService $carts,
        private CheckoutService $checkout,
        private OrderMailService $mail,
    ) {}

    public function quote(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'gift_wrap' => ['sometimes', 'boolean'],
            'promo_code' => ['nullable', 'string', 'max:40'],
            'payment_method' => ['nullable', 'string', 'in:cash_on_delivery'],
        ]);

        $cart = $this->carts->resolveCart($request->user(), $request);
        $cart->load(['items.variant.product.translations']);

        return ApiResponse::success($this->checkout->quote($cart, $validated));
    }

    public function placeOrder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'shipping_address_id' => ['nullable', 'integer', 'exists:customer_addresses,id'],
            'shipping' => ['nullable', 'array'],
            'shipping.recipient_name' => ['required_without:shipping_address_id', 'string', 'max:255'],
            'shipping.phone' => ['required_without:shipping_address_id', 'string', 'max:50'],
            'shipping.country' => ['nullable', 'string', 'max:100'],
            'shipping.governorate' => ['required_without:shipping_address_id', 'string', 'max:100'],
            'shipping.city' => ['required_without:shipping_address_id', 'string', 'max:100'],
            'shipping.area' => ['nullable', 'string', 'max:100'],
            'shipping.street' => ['required_without:shipping_address_id', 'string', 'max:255'],
            'shipping.building' => ['nullable', 'string', 'max:100'],
            'shipping.floor' => ['nullable', 'string', 'max:50'],
            'shipping.delivery_notes' => ['nullable', 'string', 'max:1000'],
            'customer_name' => ['nullable', 'string', 'max:255'],
            'customer_email' => ['nullable', 'email', 'max:255'],
            'customer_phone' => ['nullable', 'string', 'max:50'],
            'customer_notes' => ['nullable', 'string', 'max:2000'],
            'gift_wrap' => ['sometimes', 'boolean'],
            'gift_note' => ['nullable', 'string', 'max:1000'],
            'promo_code' => ['nullable', 'string', 'max:40'],
            'payment_method' => ['nullable', 'string', 'in:cash_on_delivery'],
            'website' => ['nullable', 'string', 'max:0'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
            'items' => ['sometimes', 'array'],
            'items.*.product_variant_id' => ['required_with:items', 'string'],
            'items.*.quantity' => ['required_with:items', 'integer', 'min:1', 'max:99'],
        ]);

        if (! $request->user()) {
            $request->validate([
                'customer_email' => ['required', 'email', 'max:255'],
                'customer_name' => ['required', 'string', 'max:255'],
            ]);
            $validated['customer_email'] = $request->input('customer_email');
            $validated['customer_name'] = $request->input('customer_name');
        }

        $cart = $this->carts->resolveCart($request->user(), $request);

        if (! empty($validated['items'])) {
            foreach ($validated['items'] as $item) {
                $cart = $this->carts->addItemByPublicId(
                    $cart,
                    $item['product_variant_id'],
                    (int) $item['quantity'],
                );
            }
        }

        $cart->load(['items.variant.product.translations', 'items.variant.inventoryItem']);

        $order = $this->checkout->placeOrder($request->user(), $cart, $validated);
        $payload = (new OrderResource($order))->resolve();
        $this->mail->sendPlaced($order);

        return ApiResponse::success($payload, 'Order placed successfully.', 201);
    }
}
