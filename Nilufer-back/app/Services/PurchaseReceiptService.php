<?php

namespace App\Services;

use App\Enums\PurchaseReceiptStatus;
use App\Enums\StockDirection;
use App\Enums\StockTransactionType;
use App\Models\PurchaseReceipt;
use App\Models\User;
use RuntimeException;

class PurchaseReceiptService
{
    public function __construct(
        private InventoryService $inventory,
        private AuditService $audit,
        private PurchaseService $purchases,
    ) {}

    public function post(PurchaseReceipt $receipt, User $actor): PurchaseReceipt
    {
        $receipt->load(['items', 'purchaseOrder']);

        if ($receipt->status !== PurchaseReceiptStatus::Draft) {
            throw new RuntimeException('Receipt already posted or voided.');
        }

        if ($receipt->items->isEmpty()) {
            throw new RuntimeException('Add receipt lines before posting.');
        }

        $lines = [];

        foreach ($receipt->items as $item) {
            $lines[] = [
                'inventory_item_id' => $item->inventory_item_id,
                'warehouse_id' => $receipt->warehouse_id,
                'inventory_lot_id' => null,
                'direction' => StockDirection::In,
                'quantity' => (string) $item->quantity,
                'unit_cost' => (string) $item->unit_cost,
            ];
        }

        $this->inventory->postTransaction(
            StockTransactionType::PurchaseReceipt,
            $lines,
            $actor,
            $receipt->getMorphClass(),
            $receipt->id,
            'Purchase receipt posting',
        );

        $receipt->update(['status' => PurchaseReceiptStatus::Posted]);
        $this->purchases->markReceivedQuantities($receipt);
        $this->audit->log('purchase_receipt.posted', $receipt, null, ['receipt_number' => $receipt->receipt_number], $actor->id);

        return $receipt->fresh();
    }
}
