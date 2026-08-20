<?php

namespace App\Http\Controllers\Api\V1\Webhooks;

use App\Http\Controllers\Controller;
use App\Services\OrderMailService;
use App\Services\PaymentGatewayService;
use App\Services\WhishPayService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Log;

class WhishWebhookController extends Controller
{
    public function __construct(
        private WhishPayService $whish,
        private PaymentGatewayService $payments,
        private OrderMailService $mail,
    ) {}

    public function success(Request $request): Response
    {
        if (! $this->whish->assertWebhook($request)) {
            return response('forbidden', 403);
        }

        $externalId = $this->whish->parseExternalId($request->all());
        if ($externalId) {
            $this->payments->completeWhishPayment($externalId, true);
            $order = \App\Models\Order::query()->find($externalId);
            if ($order) {
                $this->mail->sendPaid($order);
            }
            Log::channel('payments')->info('Whish payment marked paid', ['order_id' => $externalId]);
        }

        return response('ok');
    }

    public function failure(Request $request): Response
    {
        if (! $this->whish->assertWebhook($request)) {
            return response('forbidden', 403);
        }

        $externalId = $this->whish->parseExternalId($request->all());
        if ($externalId) {
            $this->payments->completeWhishPayment($externalId, false);
            Log::channel('payments')->info('Whish payment marked failed', ['order_id' => $externalId]);
        }

        return response('ok');
    }
}
