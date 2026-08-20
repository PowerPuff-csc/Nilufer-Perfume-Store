<?php

namespace App\Http\Resources;

use App\Models\Cart;
use App\Services\CartService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Cart */
class CartResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $subtotal = app(CartService::class)->calculateSubtotal($this->resource);

        return [
            'id' => $this->public_id,
            'items' => CartItemResource::collection($this->whenLoaded('items')),
            'subtotal' => (float) $subtotal,
            'currency' => $this->currency_code,
        ];
    }
}
