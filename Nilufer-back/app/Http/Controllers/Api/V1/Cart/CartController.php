<?php

namespace App\Http\Controllers\Api\V1\Cart;

use App\Http\Controllers\Controller;
use App\Http\Resources\CartResource;
use App\Services\CartService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function __construct(private CartService $carts) {}

    public function show(Request $request): JsonResponse
    {
        $cart = $this->carts->resolveCart($request->user(), $request);
        $cart->load(['items.variant.product.translations', 'items.variant.product.images']);

        return ApiResponse::success(new CartResource($cart));
    }

    public function addItem(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_variant_id' => ['required', 'string', 'exists:product_variants,public_id'],
            'quantity' => ['sometimes', 'integer', 'min:1', 'max:99'],
        ]);

        $cart = $this->carts->resolveCart($request->user(), $request);
        $cart = $this->carts->addItemByPublicId($cart, $validated['product_variant_id'], $validated['quantity'] ?? 1);
        $cart->load(['items.variant.product.translations', 'items.variant.product.images']);

        return ApiResponse::success(new CartResource($cart), 'Item added to cart.');
    }

    public function updateItem(Request $request, int $item): JsonResponse
    {
        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:0', 'max:99'],
        ]);

        $cart = $this->carts->resolveCart($request->user(), $request);
        $cartItem = $cart->items()->findOrFail($item);
        $cart = $this->carts->updateItem($cartItem, $validated['quantity']);
        $cart->load(['items.variant.product.translations', 'items.variant.product.images']);

        return ApiResponse::success(new CartResource($cart));
    }

    public function removeItem(Request $request, int $item): JsonResponse
    {
        $cart = $this->carts->resolveCart($request->user(), $request);
        $cartItem = $cart->items()->findOrFail($item);
        $cart = $this->carts->removeItem($cartItem);
        $cart->load(['items.variant.product.translations', 'items.variant.product.images']);

        return ApiResponse::success(new CartResource($cart));
    }
}
