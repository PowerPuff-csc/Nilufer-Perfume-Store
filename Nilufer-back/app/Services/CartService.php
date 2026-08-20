<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Http\Request;

class CartService
{
    public function resolveCart(?User $user, Request $request): Cart
    {
        $currency = config('nilufer.default_currency', 'USD');

        if ($user) {
            return Cart::query()->firstOrCreate(
                ['user_id' => $user->id],
                ['currency_code' => $currency, 'expires_at' => now()->addDays(30)]
            );
        }

        $sessionId = $request->session()->getId();

        return Cart::query()->firstOrCreate(
            ['session_identifier' => $sessionId, 'user_id' => null],
            ['currency_code' => $currency, 'expires_at' => now()->addDays(7)]
        );
    }

    public function addItemByPublicId(Cart $cart, string $variantPublicId, int $quantity): Cart
    {
        $variant = ProductVariant::query()
            ->where('is_active', true)
            ->whereHas('product', fn ($q) => $q->publiclyVisible())
            ->where('public_id', $variantPublicId)
            ->firstOrFail();

        return $this->addItem($cart, $variant->id, $quantity);
    }

    public function addItem(Cart $cart, int $variantId, int $quantity): Cart
    {
        $variant = ProductVariant::query()
            ->where('is_active', true)
            ->whereHas('product', fn ($q) => $q->publiclyVisible())
            ->findOrFail($variantId);

        CartItem::query()->updateOrCreate(
            ['cart_id' => $cart->id, 'product_variant_id' => $variant->id],
            ['quantity' => max(1, $quantity)]
        );

        return $cart->fresh(['items.variant.product']);
    }

    public function updateItem(CartItem $item, int $quantity): Cart
    {
        if ($quantity <= 0) {
            $item->delete();
        } else {
            $item->update(['quantity' => $quantity]);
        }

        return $item->cart->fresh(['items.variant.product']);
    }

    public function removeItem(CartItem $item): Cart
    {
        $cart = $item->cart;
        $item->delete();

        return $cart->fresh(['items.variant.product']);
    }

    public function calculateSubtotal(Cart $cart): string
    {
        $cart->loadMissing('items.variant');

        $total = '0.0000';

        foreach ($cart->items as $item) {
            $line = bcmul((string) $item->variant->price, (string) $item->quantity, 4);
            $total = bcadd($total, $line, 4);
        }

        return $total;
    }
}
