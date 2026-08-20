<?php

namespace App\Http\Resources;

use App\Models\ViralPerfume;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ViralPerfume */
class ViralPerfumeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $gender = (string) $this->gender;
        $category = match ($gender) {
            'men' => 'Men',
            'women' => 'Women',
            default => 'Unisex',
        };

        return [
            'id' => $this->public_id,
            'slug' => $this->slug,
            'brand' => $this->brand,
            'name' => $this->name,
            'gender' => $gender,
            'category' => $category,
            'fragranceFamily' => $this->fragrance_family,
            'topNotes' => $this->top_notes ?? [],
            'heartNotes' => $this->heart_notes ?? [],
            'baseNotes' => $this->base_notes ?? [],
            'description' => $this->description,
            'image' => $this->image ?: '/images/perfumes/popular/'.$this->slug.'.webp',
            'trending' => (bool) $this->trending,
            'featured' => (bool) $this->featured,
            'available' => (bool) $this->available,
            'source' => $this->source ?: 'third-party',
            'inspiredBy' => $this->inspired_by,
            'sortOrder' => (int) $this->sort_order,
        ];
    }
}
