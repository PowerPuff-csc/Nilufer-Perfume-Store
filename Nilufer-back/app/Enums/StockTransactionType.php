<?php

namespace App\Enums;

enum StockTransactionType: string
{
    case PurchaseReceipt = 'purchase_receipt';
    case Sale = 'sale';
    case ProductionConsumption = 'production_consumption';
    case ProductionOutput = 'production_output';
    case Adjustment = 'adjustment';
    case Transfer = 'transfer';
    case Return = 'return';
    case VoidReversal = 'void_reversal';
}
