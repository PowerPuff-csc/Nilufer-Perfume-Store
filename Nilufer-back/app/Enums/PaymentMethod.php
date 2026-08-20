<?php

namespace App\Enums;

enum PaymentMethod: string
{
    case Cash = 'cash';
    case Card = 'card';
    case BankTransfer = 'bank_transfer';
    case Other = 'other';
    case CashOnDelivery = 'cash_on_delivery';
    case Stripe = 'stripe';
    case Whish = 'whish';

    public function isOnlineGateway(): bool
    {
        return in_array($this, [self::Stripe, self::Whish], true);
    }
}
