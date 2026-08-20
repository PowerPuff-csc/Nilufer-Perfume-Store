<?php

use App\Http\Controllers\Api\V1\Admin\AuditLogController;
use App\Http\Controllers\Api\V1\Admin\CategoryController;
use App\Http\Controllers\Api\V1\Admin\CollectionController;
use App\Http\Controllers\Api\V1\Admin\CurrencyController;
use App\Http\Controllers\Api\V1\Admin\ExpenseCategoryController;
use App\Http\Controllers\Api\V1\Admin\ExpenseController;
use App\Http\Controllers\Api\V1\Admin\InventoryItemController;
use App\Http\Controllers\Api\V1\Admin\OrderController;
use App\Http\Controllers\Api\V1\Admin\PaymentController;
use App\Http\Controllers\Api\V1\Admin\PermissionController;
use App\Http\Controllers\Api\V1\Admin\ProductController;
use App\Http\Controllers\Api\V1\Admin\ProductionBatchController;
use App\Http\Controllers\Api\V1\Admin\PurchaseOrderController;
use App\Http\Controllers\Api\V1\Admin\PurchaseReceiptController;
use App\Http\Controllers\Api\V1\Admin\RecipeController;
use App\Http\Controllers\Api\V1\Admin\RefundController;
use App\Http\Controllers\Api\V1\Admin\RoleController;
use App\Http\Controllers\Api\V1\Admin\SiteSettingController;
use App\Http\Controllers\Api\V1\Admin\StockTransactionController;
use App\Http\Controllers\Api\V1\Admin\SupplierController;
use App\Http\Controllers\Api\V1\Admin\UnitController;
use App\Http\Controllers\Api\V1\Admin\UserController;
use App\Http\Controllers\Api\V1\Admin\WarehouseController;
use Illuminate\Support\Facades\Route;

Route::apiResource('users', UserController::class)
    ->middleware('permission:users.manage');

Route::get('customers', [\App\Http\Controllers\Api\V1\Admin\CustomerController::class, 'index'])
    ->middleware('permission:sales.view');

Route::get('permissions', [PermissionController::class, 'index'])
    ->middleware('permission:roles.manage');

Route::apiResource('roles', RoleController::class)
    ->middleware('permission:roles.manage');

Route::apiResource('categories', CategoryController::class)
    ->middleware('permission:catalogue.manage');

Route::apiResource('collections', CollectionController::class)
    ->middleware('permission:catalogue.manage');

Route::post('products/{product}/variants', [ProductController::class, 'storeVariant'])
    ->middleware('permission:catalogue.manage');
Route::post('products/{product}/images', [ProductController::class, 'storeImage'])
    ->middleware('permission:catalogue.manage');
Route::apiResource('products', ProductController::class)
    ->middleware('permission:catalogue.manage');

Route::apiResource('viral-perfumes', \App\Http\Controllers\Api\V1\Admin\ViralPerfumeController::class)
    ->middleware('permission:catalogue.manage');

Route::get('units', [UnitController::class, 'index'])
    ->middleware('permission:inventory.manage');

Route::get('currencies', [CurrencyController::class, 'index']);
Route::get('exchange-rates', [CurrencyController::class, 'rates']);

Route::apiResource('inventory-items', InventoryItemController::class)
    ->middleware('permission:inventory.manage');

Route::apiResource('warehouses', WarehouseController::class)
    ->middleware('permission:inventory.manage');

Route::post('stock-transactions/stock-in', [StockTransactionController::class, 'stockIn'])
    ->middleware('permission:inventory.manage');
Route::post('stock-transactions/stock-out', [StockTransactionController::class, 'stockOut'])
    ->middleware('permission:inventory.manage');
Route::post('stock-transactions/transfer', [StockTransactionController::class, 'transfer'])
    ->middleware('permission:inventory.manage');
Route::post('stock-transactions/{stockTransaction}/void', [StockTransactionController::class, 'void'])
    ->middleware('permission:inventory.manage');
Route::apiResource('stock-transactions', StockTransactionController::class)
    ->middleware('permission:inventory.manage');

Route::apiResource('suppliers', SupplierController::class)
    ->middleware('permission:purchases.manage');

Route::post('purchase-orders/{purchaseOrder}/items', [PurchaseOrderController::class, 'storeItem'])
    ->middleware('permission:purchases.manage');
Route::put('purchase-orders/{purchaseOrder}/items/{item}', [PurchaseOrderController::class, 'updateItem'])
    ->middleware('permission:purchases.manage');
Route::delete('purchase-orders/{purchaseOrder}/items/{item}', [PurchaseOrderController::class, 'destroyItem'])
    ->middleware('permission:purchases.manage');
Route::post('purchase-orders/{purchaseOrder}/approve', [PurchaseOrderController::class, 'approve'])
    ->middleware('permission:purchases.manage');
Route::post('purchase-orders/{purchaseOrder}/cancel', [PurchaseOrderController::class, 'cancel'])
    ->middleware('permission:purchases.manage');
Route::post('purchase-orders/{purchaseOrder}/payments', [PurchaseOrderController::class, 'storePayment'])
    ->middleware('permission:purchases.manage');
Route::apiResource('purchase-orders', PurchaseOrderController::class)
    ->middleware('permission:purchases.manage');

Route::post('purchase-receipts/{purchaseReceipt}/items', [PurchaseReceiptController::class, 'storeItem'])
    ->middleware('permission:purchases.manage');
Route::post('purchase-receipts/{purchaseReceipt}/post', [PurchaseReceiptController::class, 'post'])
    ->middleware('permission:purchases.manage');
Route::apiResource('purchase-receipts', PurchaseReceiptController::class)
    ->middleware('permission:purchases.manage');

Route::post('recipes/{recipe}/items', [RecipeController::class, 'storeItem'])
    ->middleware('permission:production.manage');
Route::delete('recipes/{recipe}/items/{item}', [RecipeController::class, 'destroyItem'])
    ->middleware('permission:production.manage');
Route::post('recipes/{recipe}/activate', [RecipeController::class, 'activate'])
    ->middleware('permission:production.manage');
Route::apiResource('recipes', RecipeController::class)
    ->middleware('permission:production.manage');

Route::post('production-batches/{productionBatch}/complete', [ProductionBatchController::class, 'complete'])
    ->middleware('permission:production.manage');
Route::apiResource('production-batches', ProductionBatchController::class)
    ->middleware('permission:production.manage');

Route::post('orders/direct-sale', [OrderController::class, 'directSale'])
    ->middleware('permission:sales.manage');
Route::post('orders/{order}/status', [OrderController::class, 'transition'])
    ->middleware('permission:sales.manage');
Route::post('orders/{order}/fulfill', [OrderController::class, 'fulfill'])
    ->middleware('permission:sales.manage');
Route::post('orders/{order}/payments', [OrderController::class, 'storePayment'])
    ->middleware('permission:sales.manage');
Route::post('orders/{order}/refunds', [OrderController::class, 'storeRefund'])
    ->middleware('permission:sales.manage');
Route::get('orders/{order}/invoice', [\App\Http\Controllers\Api\V1\Admin\OrderInvoiceController::class, 'show'])
    ->middleware('permission:sales.view');
Route::apiResource('orders', OrderController::class)
    ->middleware('permission:sales.manage');

Route::apiResource('payments', PaymentController::class)
    ->middleware('permission:sales.manage');

Route::apiResource('refunds', RefundController::class)
    ->middleware('permission:sales.manage');

Route::apiResource('expense-categories', ExpenseCategoryController::class)
    ->middleware('permission:expenses.manage');

Route::post('expenses/direct', [ExpenseController::class, 'recordDirect'])
    ->middleware('permission:expenses.manage');
Route::post('expenses/{expense}/post', [ExpenseController::class, 'post'])
    ->middleware('permission:expenses.manage');
Route::post('expenses/{expense}/void', [ExpenseController::class, 'void'])
    ->middleware('permission:expenses.manage');
Route::post('expenses/{expense}/attachments', [ExpenseController::class, 'attach'])
    ->middleware('permission:expenses.manage');
Route::apiResource('expenses', ExpenseController::class)
    ->middleware('permission:expenses.manage');

Route::get('audit-logs', [AuditLogController::class, 'index'])
    ->middleware('permission:audit.view');

Route::get('settings', [SiteSettingController::class, 'index'])
    ->middleware('permission:settings.manage');

Route::put('settings', [SiteSettingController::class, 'update'])
    ->middleware('permission:settings.manage');

Route::get('contact-messages', [\App\Http\Controllers\Api\V1\Admin\ContactMessageController::class, 'index'])
    ->middleware('permission:leads.view');
Route::patch('contact-messages/{contactMessage}', [\App\Http\Controllers\Api\V1\Admin\ContactMessageController::class, 'update'])
    ->middleware('permission:leads.manage');

Route::patch('scent-quiz-submissions/{scentQuizSubmission}', [\App\Http\Controllers\Api\V1\Admin\ScentQuizSubmissionController::class, 'update'])
    ->middleware('permission:leads.manage');
Route::get('scent-quiz-submissions', [\App\Http\Controllers\Api\V1\Admin\ScentQuizSubmissionController::class, 'index'])
    ->middleware('permission:leads.view');

Route::get('custom-fragrances', [\App\Http\Controllers\Api\V1\Admin\CustomFragranceRequestController::class, 'index'])
    ->middleware('permission:leads.view');
Route::get('custom-fragrances/{customFragranceRequest}', [\App\Http\Controllers\Api\V1\Admin\CustomFragranceRequestController::class, 'show'])
    ->middleware('permission:leads.view');
Route::patch('custom-fragrances/{customFragranceRequest}', [\App\Http\Controllers\Api\V1\Admin\CustomFragranceRequestController::class, 'update'])
    ->middleware('permission:leads.manage');
