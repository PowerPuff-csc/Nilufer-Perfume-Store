<?php

namespace App\Services;

use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Exceptions\UserFacingException;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;

class PaymentGatewayService
{
    /**
     * @return array<int, array{id: string, label: string, note: string, enabled: bool}>
     */
    public function availableMethods(): array
    {
        return [
            [
                'id' => PaymentMethod::CashOnDelivery->value,
                'label' => 'Pay on delivery',
                'note' => 'No card is charged online. Payment is collected when your fragrance arrives.',
                'enabled' => true,
            ],
        ];
    }

    public function assertMethodEnabled(PaymentMethod $method): void
    {
        $row = collect($this->availableMethods())->firstWhere('id', $method->value);

        if (! $row || ! ($row['enabled'] ?? false)) {
            throw new UserFacingException('This payment method is not available.');
        }
    }

    /**
     * Online gateways are disabled. Checkout is cash on delivery only.
     *
     * @return array{redirect_url: string, gateway: string}
     */
    public function startOnlinePayment(Order $order): array
    {
        throw new UserFacingException('Online payment is not available. Pay on delivery.');
    }

    public function markPaid(Order $order, PaymentMethod $method, string $reference, ?string $gatewayRef = null): Payment
    {
        return DB::transaction(function () use ($order, $method, $reference, $gatewayRef) {
            $existing = $order->payments()
                ->where('status', PaymentStatus::Paid)
                ->where('reference', $reference)
                ->first();

            if ($existing) {
                return $existing;
            }

            $payment = Payment::query()->create([
                'order_id' => $order->id,
                'payment_number' => 'PAY-'.now()->format('Ymd').'-'.strtoupper(substr(uniqid(), -6)),
                'method' => $method->value,
                'gateway' => $method->value,
                'status' => PaymentStatus::Paid,
                'currency_code' => $order->currency_code,
                'amount' => $order->grand_total,
                'base_amount' => $order->base_grand_total,
                'reference' => $gatewayRef ?: $reference,
                'paid_at' => now(),
            ]);

            $order->update([
                'payment_status' => PaymentStatus::Paid,
            ]);

            OrderStatusHistory::query()->create([
                'order_id' => $order->id,
                'old_status' => $order->status->value,
                'new_status' => $order->status->value,
                'note' => 'Payment recorded via '.$method->value,
                'changed_by' => null,
                'created_at' => now(),
            ]);

            return $payment;
        });
    }
}
