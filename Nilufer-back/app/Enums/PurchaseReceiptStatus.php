<?php

namespace App\Enums;

enum PurchaseReceiptStatus: string
{
    case Draft = 'draft';
    case Posted = 'posted';
    case Voided = 'voided';
}
