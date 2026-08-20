<?php

namespace App\Http\Controllers\Api\V1\Account;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class InvoiceController extends Controller
{
    public function show(Request $request, string $publicId): Response
    {
        $order = $request->user()->orders()
            ->where('public_id', $publicId)
            ->with(['items', 'addresses'])
            ->firstOrFail();

        return response()
            ->view('invoices.order', ['order' => $order])
            ->header('Content-Type', 'text/html; charset=UTF-8');
    }
}
