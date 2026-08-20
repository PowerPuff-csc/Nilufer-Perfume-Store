<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Response;

class OrderInvoiceController extends Controller
{
    public function show(Order $order): Response
    {
        $order->load(['items', 'addresses']);

        return response()
            ->view('invoices.order', ['order' => $order])
            ->header('Content-Type', 'text/html; charset=UTF-8');
    }
}
