<?php

namespace App\Http\Resources;

use App\Models\Category;
use App\Services\LocaleService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Category */
class PublicCategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $translation = app(LocaleService::class)->pickTranslation($this->whenLoaded('translations'));

        return [
            'id' => $this->public_id,
            'slug' => $this->slug,
            'name' => $translation?->name ?? $this->slug,
        ];
    }
}
