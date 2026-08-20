<?php

namespace App\Http\Resources;

use App\Models\ProductVariant;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ProductVariant */
class PublicProductVariantResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->public_id,
            'sku' => $this->sku,
            'label' => $this->label,
            'volumeMl' => $this->volume_ml !== null ? (float) $this->volume_ml : null,
            'price' => (float) $this->price,
            'compareAtPrice' => $this->compare_at_price !== null ? (float) $this->compare_at_price : null,
            'currency' => $this->currency_code,
            'available' => (bool) $this->is_active,
        ];
    }
}
