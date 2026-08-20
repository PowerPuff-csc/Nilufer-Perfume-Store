<?php

namespace App\Services;

use App\Models\Order;

class OrderTrackingService
{
    public function track(?string $orderNumber, ?string $publicId, ?string $email, ?string $phone): ?array
    {
        if ((! $orderNumber && ! $publicId) || ! $email) {
            return null;
        }

        $order = Order::query()
            ->when($orderNumber, fn ($q) => $q->where('order_number', $orderNumber))
            ->when($publicId, fn ($q) => $q->where('public_id', $publicId))
            ->first();

        if (! $order) {
            return null;
        }

        $emailMatch = strcasecmp((string) $order->customer_email, $email) === 0;
        if (! $emailMatch) {
            return null;
        }

        if ($phone) {
            $phoneMatch = $this->normalizePhone((string) $order->customer_phone) === $this->normalizePhone($phone);
            if (! $phoneMatch) {
                return null;
            }
        }

        return [
            'public_id' => $order->public_id,
            'order_number' => $order->order_number,
            'status' => $order->status->value,
            'payment_status' => $order->payment_status->value,
            'fulfillment_status' => $order->fulfillment_status->value,
            'placed_at' => $order->placed_at?->toIso8601String(),
            'completed_at' => $order->completed_at?->toIso8601String(),
            'cancelled_at' => $order->cancelled_at?->toIso8601String(),
            'items' => $order->items()->get(['product_name_snapshot', 'variant_name_snapshot', 'quantity'])->map(fn ($item) => [
                'product_name' => $item->product_name_snapshot,
                'variant_name' => $item->variant_name_snapshot,
                'quantity' => (int) $item->quantity,
            ])->all(),
        ];
    }

    private function normalizePhone(string $phone): string
    {
        return preg_replace('/\D+/', '', $phone) ?? '';
    }
}
