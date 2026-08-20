<?php

namespace App\Http\Controllers\Api\V1\Webhooks;

use App\Http\Controllers\Controller;
use App\Services\OrderMailService;
use App\Services\PaymentGatewayService;
use App\Services\StripeCheckoutService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Log;
use Stripe\Exception\SignatureVerificationException;
use UnexpectedValueException;

class StripeWebhookController extends Controller
{
    public function __construct(
        private StripeCheckoutService $stripe,
        private PaymentGatewayService $payments,
        private OrderMailService $mail,
    ) {}

    public function __invoke(Request $request): Response
    {
        $signature = (string) $request->header('Stripe-Signature', '');

        try {
            $event = $this->stripe->constructEvent($request->getContent(), $signature);
        } catch (UnexpectedValueException|SignatureVerificationException) {
            return response('Invalid Stripe signature.', 400);
        }

        if ($event->type === 'checkout.session.completed') {
            /** @var \Stripe\Checkout\Session $session */
            $session = $event->data->object;
            $this->payments->completeStripeSession($session);
            $order = \App\Models\Order::query()
                ->where('public_id', $session->client_reference_id)
                ->first();
            if ($order) {
                $this->mail->sendPaid($order);
            }
            Log::channel('payments')->info('Stripe checkout completed', [
                'session' => $session->id,
                'order' => $session->client_reference_id,
            ]);
        }

        return response('ok');
    }
}
