<?php

namespace App\Services;

use App\Models\Order;
use RuntimeException;
use Stripe\Checkout\Session;
use Stripe\Stripe;
use Stripe\Webhook;

class StripeCheckoutService
{
    public function enabled(): bool
    {
        return filled(config('services.stripe.secret'));
    }

    public function createSession(Order $order): Session
    {
        if (! $this->enabled()) {
            throw new RuntimeException('Stripe is not configured.');
        }

        Stripe::setApiKey(config('services.stripe.secret'));

        $frontend = rtrim((string) config('nilufer.frontend_url'), '/');
        $amount = (int) round(((float) $order->grand_total) * 100);

        if ($amount < 50) {
            throw new RuntimeException('Stripe cannot charge this order total.');
        }

        return Session::create([
            'mode' => 'payment',
            'success_url' => $frontend.'/checkout/success?order='.$order->public_id.'&session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => $frontend.'/checkout?canceled=1&order='.$order->public_id,
            'client_reference_id' => $order->public_id,
            'customer_email' => $order->customer_email ?: null,
            'metadata' => [
                'order_public_id' => $order->public_id,
                'order_number' => $order->order_number,
            ],
            'line_items' => [[
                'quantity' => 1,
                'price_data' => [
                    'currency' => strtolower($order->currency_code),
                    'unit_amount' => $amount,
                    'product_data' => [
                        'name' => 'NİLÜFER · '.$order->order_number,
                    ],
                ],
            ]],
        ]);
    }

    public function constructEvent(string $payload, string $signature): \Stripe\Event
    {
        $secret = config('services.stripe.webhook_secret');
        if (! $secret) {
            throw new RuntimeException('Stripe webhook secret is not configured.');
        }

        return Webhook::constructEvent($payload, $signature, $secret);
    }
}
