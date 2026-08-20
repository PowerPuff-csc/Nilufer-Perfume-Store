<?php

namespace App\Http\Resources;

use App\Models\Product;
use App\Services\LocaleService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin Product */
class PublicProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $localeService = app(LocaleService::class);
        $translation = $localeService->pickTranslation($this->whenLoaded('translations'));
        $primaryImage = $this->whenLoaded('images', fn () => $this->images->firstWhere('is_primary', true) ?? $this->images->first());
        $note = $this->whenLoaded('fragranceNotes', function () {
            return $this->fragranceNotes->pluck('name')->take(3)->implode(' · ');
        }, '');

        $imageUrl = null;
        $placeholder = true;

        if ($primaryImage) {
            $imageUrl = Storage::disk($primaryImage->disk)->url($primaryImage->path);
            $placeholder = false;
        }

        return [
            'id' => $this->public_id,
            'slug' => $this->slug,
            'name' => $translation?->name ?? $this->slug,
            'subtitle' => $translation?->short_description ?? '',
            'description' => $translation?->description ?? '',
            'note' => $note ?: ($translation?->ingredients_text ?? ''),
            'fragranceNotes' => $this->whenLoaded('fragranceNotes', function () {
                return $this->fragranceNotes->map(static function ($item) {
                    return [
                        'name' => $item->name,
                        'family' => $item->family,
                        'stage' => $item->pivot?->stage,
                    ];
                })->values();
            }, []),
            'palette' => $this->palette ?? config('nilufer.default_product_palette'),
            'image' => $imageUrl,
            'imageAlt' => $primaryImage?->alt_text ?? $translation?->name,
            'placeholder' => $placeholder,
            'images' => PublicProductImageResource::collection(
                $this->whenLoaded('images', fn () => $this->images->sortBy('sort_order'), collect())
            ),
            'variants' => PublicProductVariantResource::collection(
                $this->whenLoaded('variants', fn () => $this->variants->where('is_active', true)->sortBy('sort_order'), collect())
            ),
        ];
    }
}
