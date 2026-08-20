<?php

namespace App\Services;

use App\Enums\FulfillmentStatus;
use App\Enums\OrderSource;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Exceptions\UserFacingException;
use App\Models\Cart;
use App\Models\CustomerAddress;
use App\Models\Order;
use App\Models\OrderAddress;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\PromoCode;
use App\Models\StockBalance;
use App\Models\User;
use App\Support\StoreSettings;
use Illuminate\Support\Facades\DB;

class CheckoutService
{
    public function __construct(
        private CartService $cartService,
        private PaymentGatewayService $payments,
    ) {}

    public function quote(Cart $cart, array $options = []): array
    {
        $cart->loadMissing('items.variant.product.translations');

        $subtotal = $this->cartService->calculateSubtotal($cart);
        $threshold = StoreSettings::number('free_shipping_threshold_usd', 0);
        $shippingFee = StoreSettings::number('standard_shipping_usd', 0);
        $shipping = ($threshold <= 0 || (float) $subtotal >= $threshold)
            ? '0.0000'
            : number_format($shippingFee, 4, '.', '');
        $tax = '0.0000';
        $promo = $this->resolvePromo($options['promo_code'] ?? null, (float) $subtotal);
        $discount = number_format($promo['discount'], 4, '.', '');
        $giftWrap = (bool) ($options['gift_wrap'] ?? false);
        $giftFee = $giftWrap ? StoreSettings::number('gift_wrap_fee_usd', 0) : 0;
        $afterDiscount = bcsub($subtotal, $discount, 4);
        $grand = bcadd(
            bcadd(bcadd($afterDiscount, $shipping, 4), $tax, 4),
            number_format($giftFee, 4, '.', ''),
            4,
        );

        $method = $this->resolveMethod($options['payment_method'] ?? null);
        $methods = $this->payments->availableMethods();
        $selected = collect($methods)->firstWhere('id', $method->value) ?? $methods[0];

        return [
            'currency' => $cart->currency_code,
            'subtotal' => (float) $subtotal,
            'shipping_total' => (float) $shipping,
            'tax_total' => (float) $tax,
            'discount_total' => (float) $discount,
            'gift_wrap_fee' => (float) $giftFee,
            'gift_wrap_enabled' => StoreSettings::boolean('gift_wrap_enabled', true),
            'promo_code' => $promo['code'],
            'promo_message' => $promo['message'],
            'grand_total' => (float) $grand,
            'payment_method' => $selected['id'],
            'payment_label' => $selected['label'],
            'payment_note' => $selected['note'],
            'payment_methods' => $methods,
            'items' => $cart->items->map(fn ($item) => [
                'variant_id' => $item->variant->public_id,
                'quantity' => (int) $item->quantity,
                'unit_price' => (float) $item->variant->price,
                'line_total' => (float) bcmul((string) $item->variant->price, (string) $item->quantity, 4),
            ])->values()->all(),
        ];
    }

    public function placeOrder(
        ?User $user,
        Cart $cart,
        array $payload,
    ): Order {
        $idempotencyKey = $this->scopedIdempotencyKey($user, $cart, $payload);
        if ($idempotencyKey) {
            $existing = Order::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return $existing;
            }
        }

        if ($cart->items()->count() === 0) {
            throw new UserFacingException('Cart is empty.');
        }

        $this->assertStockAvailable($cart);

        $payload['idempotency_key'] = $idempotencyKey;

        $method = $this->resolveMethod($payload['payment_method'] ?? null);
        $this->payments->assertMethodEnabled($method);

        $quote = $this->quote($cart, $payload);
        $address = $this->resolveAddress($user, $payload);

        if (! $address) {
            throw new UserFacingException('A delivery address is required.');
        }

        $order = DB::transaction(function () use ($user, $cart, $payload, $quote, $address, $method) {
            $order = Order::query()->create([
                'order_number' => $this->generateOrderNumber(),
                'user_id' => $user?->id,
                'source' => OrderSource::Website,
                'status' => OrderStatus::Pending,
                'payment_status' => PaymentStatus::Pending,
                'payment_method' => $method->value,
                'fulfillment_status' => FulfillmentStatus::Unfulfilled,
                'currency_code' => $cart->currency_code,
                'exchange_rate_to_base' => '1.0000',
                'subtotal' => number_format($quote['subtotal'], 4, '.', ''),
                'discount_total' => number_format($quote['discount_total'], 4, '.', ''),
                'promo_code' => $quote['promo_code'],
                'shipping_total' => number_format($quote['shipping_total'], 4, '.', ''),
                'tax_total' => number_format($quote['tax_total'], 4, '.', ''),
                'grand_total' => number_format($quote['grand_total'], 4, '.', ''),
                'base_grand_total' => number_format($quote['grand_total'], 4, '.', ''),
                'customer_name' => $user?->name ?: ($payload['customer_name'] ?? $address['recipient_name']),
                'customer_email' => $user?->email ?: ($payload['customer_email'] ?? null),
                'customer_phone' => $user?->phone ?: ($payload['customer_phone'] ?? $address['phone'] ?? ''),
                'customer_notes' => $payload['customer_notes'] ?? null,
                'gift_wrap' => (bool) ($payload['gift_wrap'] ?? false),
                'gift_note' => ! empty($payload['gift_wrap']) ? ($payload['gift_note'] ?? null) : null,
                'placed_at' => now(),
                'idempotency_key' => $payload['idempotency_key'] ?? null,
            ]);

            $cart->loadMissing('items.variant.product.translations', 'items.variant.inventoryItem.stockBalances');

            foreach ($cart->items as $item) {
                $variant = $item->variant;
                $translation = app(LocaleService::class)->pickTranslation($variant->product->translations);
                $inventoryItemId = $variant->inventoryItem?->id;

                OrderItem::query()->create([
                    'order_id' => $order->id,
                    'product_variant_id' => $variant->id,
                    'inventory_item_id' => $inventoryItemId,
                    'sku_snapshot' => $variant->sku,
                    'product_name_snapshot' => $translation?->name ?? $variant->product->slug,
                    'variant_name_snapshot' => $variant->label,
                    'quantity' => $item->quantity,
                    'unit_price' => $variant->price,
                    'unit_cost_snapshot' => $this->unitCostFor($variant),
                    'discount_total' => '0.0000',
                    'tax_total' => '0.0000',
                    'line_total' => bcmul((string) $variant->price, (string) $item->quantity, 4),
                    'base_line_total' => bcmul((string) $variant->price, (string) $item->quantity, 4),
                ]);
            }

            OrderAddress::query()->create([
                'order_id' => $order->id,
                'type' => 'shipping',
                'recipient_name' => $address['recipient_name'],
                'phone' => $address['phone'],
                'country' => $address['country'] ?? 'Lebanon',
                'governorate' => $address['governorate'] ?? '',
                'city' => $address['city'] ?? '',
                'area' => $address['area'] ?? '',
                'street' => $address['street'] ?? '',
                'building' => $address['building'] ?? '',
                'floor' => $address['floor'] ?? null,
                'delivery_notes' => $address['delivery_notes'] ?? null,
            ]);

            OrderStatusHistory::query()->create([
                'order_id' => $order->id,
                'old_status' => null,
                'new_status' => OrderStatus::Pending->value,
                'note' => 'Order placed via website',
                'changed_by' => $user?->id,
                'created_at' => now(),
            ]);

            if (! empty($quote['promo_code'])) {
                PromoCode::query()->where('code', $quote['promo_code'])->increment('used_count');
            }

            $cart->items()->delete();

            return $order->fresh(['items', 'addresses', 'payments']);
        });

        return $order;
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>|null
     */
    private function resolveAddress(?User $user, array $payload): ?array
    {
        if (! empty($payload['shipping']) && is_array($payload['shipping'])) {
            return $payload['shipping'];
        }

        if ($user && ! empty($payload['shipping_address_id'])) {
            $address = CustomerAddress::where('user_id', $user->id)
                ->findOrFail($payload['shipping_address_id']);

            return $address->only([
                'recipient_name',
                'phone',
                'country',
                'governorate',
                'city',
                'area',
                'street',
                'building',
                'floor',
                'delivery_notes',
            ]);
        }

        return null;
    }

    private function resolveMethod(?string $value): PaymentMethod
    {
        return PaymentMethod::CashOnDelivery;
    }

    /**
     * @return array{code: string|null, discount: float, message: string|null}
     */
    private function resolvePromo(mixed $code, float $subtotal): array
    {
        $code = is_string($code) ? strtoupper(trim($code)) : '';
        if ($code === '') {
            return ['code' => null, 'discount' => 0, 'message' => null];
        }

        $promo = PromoCode::query()->where('code', $code)->first();
        if (! $promo || ! $promo->isUsable($subtotal)) {
            return ['code' => null, 'discount' => 0, 'message' => 'This code cannot be applied.'];
        }

        return [
            'code' => $promo->code,
            'discount' => $promo->discountFor($subtotal),
            'message' => 'Code applied.',
        ];
    }

    private function unitCostFor($variant): string
    {
        $inventoryItem = $variant->inventoryItem;
        if (! $inventoryItem) {
            return '0.0000';
        }

        $avg = StockBalance::query()
            ->where('inventory_item_id', $inventoryItem->id)
            ->avg('average_unit_cost');

        return number_format((float) ($avg ?? 0), 4, '.', '');
    }

    private function assertStockAvailable(Cart $cart): void
    {
        if (config('nilufer.allow_negative_stock')) {
            return;
        }

        $cart->loadMissing('items.variant.inventoryItem');

        foreach ($cart->items as $item) {
            $inventoryItem = $item->variant?->inventoryItem;
            if (! $inventoryItem) {
                continue;
            }

            $available = (float) StockBalance::query()
                ->where('inventory_item_id', $inventoryItem->id)
                ->sum('quantity');

            if ($available < (float) $item->quantity) {
                $name = $item->variant->label ?: $inventoryItem->name;
                throw new UserFacingException("{$name} does not have enough stock.");
            }
        }
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function scopedIdempotencyKey(?User $user, Cart $cart, array $payload): ?string
    {
        $raw = $payload['idempotency_key'] ?? null;
        if (! is_string($raw) || trim($raw) === '') {
            return null;
        }

        return hash('sha256', implode('|', [
            (string) ($user?->id ?: 'guest'),
            (string) $cart->id,
            trim($raw),
        ]));
    }

    private function generateOrderNumber(): string
    {
        return 'NLF-'.now()->format('Ymd').'-'.strtoupper(substr(uniqid(), -6));
    }
}
