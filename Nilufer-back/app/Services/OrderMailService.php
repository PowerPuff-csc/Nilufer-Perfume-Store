<?php

namespace App\Services;

use App\Mail\OrderStatusMail;
use App\Models\Order;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class OrderMailService
{
    public function sendPlaced(Order $order): void
    {
        $this->send($order, 'NİLÜFER · Order received', 'We have your order and will collect payment on delivery.');
    }

    public function sendPaid(Order $order): void
    {
        $this->send($order, 'NİLÜFER · Payment received', 'Your payment is confirmed. The atelier is preparing your order.');
    }

    private function send(Order $order, string $subject, string $intro): void
    {
        if (! $order->customer_email) {
            return;
        }

        try {
            Mail::to($order->customer_email)->queue(new OrderStatusMail($order, $subject, $intro));
        } catch (Throwable $exception) {
            Log::channel('payments')->warning('Order mail failed', [
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}
