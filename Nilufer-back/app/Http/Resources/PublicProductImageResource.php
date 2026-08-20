<?php

namespace App\Http\Resources;

use App\Models\ProductImage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin ProductImage */
class PublicProductImageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'url' => Storage::disk($this->disk)->url($this->path),
            'alt' => $this->alt_text,
            'isPrimary' => (bool) $this->is_primary,
            'sortOrder' => (int) $this->sort_order,
        ];
    }
}
