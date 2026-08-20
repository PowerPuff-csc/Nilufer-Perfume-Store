<?php

namespace App\Http\Resources;

use App\Models\CartItem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin CartItem */
class CartItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $variant = $this->whenLoaded('variant');
        $product = $variant?->product;
        $translation = $product && $product->relationLoaded('translations')
            ? app(\App\Services\LocaleService::class)->pickTranslation($product->translations)
            : null;
        $primaryImage = $product && $product->relationLoaded('images')
            ? ($product->images->firstWhere('is_primary', true) ?? $product->images->first())
            : null;
        $imageUrl = $primaryImage
            ? \Illuminate\Support\Facades\Storage::disk($primaryImage->disk)->url($primaryImage->path)
            : null;

        return [
            'id' => (string) $this->id,
            'productId' => $product?->public_id,
            'productSlug' => $product?->slug,
            'productName' => $translation?->name ?? $product?->slug,
            'variantId' => $variant?->public_id,
            'variantLabel' => $variant?->label,
            'image' => $imageUrl,
            'quantity' => (int) $this->quantity,
            'unit_price' => $variant ? (float) $variant->price : null,
            'line_total' => $variant ? (float) bcmul((string) $variant->price, (string) $this->quantity, 4) : null,
            'currency' => $variant?->currency_code,
        ];
    }
}
