<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class WhishPayService
{
    public function enabled(): bool
    {
        return filled(config('services.whish.channel'))
            && filled(config('services.whish.secret'));
    }

    /**
     * @return array{collect_url: string, external_id: int}
     */
    public function createPayment(Order $order): array
    {
        if (! $this->enabled()) {
            throw new RuntimeException('Whish Pay is not configured.');
        }

        $frontend = rtrim((string) config('nilufer.frontend_url'), '/');
        $api = rtrim((string) config('app.url'), '/');
        $externalId = (int) $order->id;
        $token = urlencode($this->webhookToken());
        $websiteUrl = config('services.whish.website_url') ?: $frontend;

        $response = Http::timeout(30)
            ->acceptJson()
            ->withHeaders([
                'channel' => config('services.whish.channel'),
                'secret' => config('services.whish.secret'),
                'websiteurl' => $websiteUrl,
            ])
            ->post($this->endpoint('/payment'), [
                'amount' => round((float) $order->grand_total, 2),
                'currency' => $order->currency_code,
                'invoice' => $order->order_number,
                'externalId' => $externalId,
                'successCallbackUrl' => $api.'/api/v1/webhooks/whish/success?token='.$token,
                'failureCallbackUrl' => $api.'/api/v1/webhooks/whish/failure?token='.$token,
                'successRedirectUrl' => $frontend.'/checkout/success?order='.$order->public_id,
                'failureRedirectUrl' => $frontend.'/checkout?canceled=1&order='.$order->public_id,
            ]);

        if (! $response->successful()) {
            throw new RuntimeException('Whish Pay could not start this payment.');
        }

        $collectUrl = $response->json('collectUrl')
            ?? $response->json('data.collectUrl')
            ?? $response->json('collect_url');

        if (! is_string($collectUrl) || $collectUrl === '') {
            throw new RuntimeException('Whish Pay did not return a payment URL. Confirm merchant credentials and official API docs.');
        }

        return [
            'collect_url' => $collectUrl,
            'external_id' => $externalId,
        ];
    }

    public function parseExternalId(mixed $payload): ?int
    {
        if (is_array($payload)) {
            $value = $payload['externalId'] ?? $payload['external_id'] ?? $payload['data']['externalId'] ?? null;

            return is_numeric($value) ? (int) $value : null;
        }

        return is_numeric($payload) ? (int) $payload : null;
    }

    public function webhookToken(): string
    {
        return (string) (config('services.whish.webhook_token') ?: config('services.whish.secret'));
    }

    public function assertWebhook(\Illuminate\Http\Request $request): bool
    {
        $expected = $this->webhookToken();
        $provided = (string) ($request->query('token') ?: $request->header('X-Whish-Token', ''));

        return $expected !== '' && hash_equals($expected, $provided);
    }

    private function endpoint(string $path): string
    {
        $base = config('services.whish.env') === 'production'
            ? 'https://whish.money/itel-service/api'
            : 'https://lb.sandbox.whish.money/itel-service/api';

        return $base.$path;
    }
}
