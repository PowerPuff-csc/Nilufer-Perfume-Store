<?php

namespace App\Http\Resources;

use App\Models\CustomFragranceRequest;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin CustomFragranceRequest */
class CustomFragranceRequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->public_id,
            'name' => $this->name,
            'recipient' => $this->recipient,
            'email' => $this->email,
            'moods' => $this->moods ?? [],
            'families' => $this->families ?? [],
            'top_notes' => $this->top_notes ?? [],
            'heart_notes' => $this->heart_notes ?? [],
            'base_notes' => $this->base_notes ?? [],
            'intensity' => $this->intensity,
            'occasions' => $this->occasions ?? [],
            'memory' => $this->memory,
            'bottle_options' => $this->bottle_options ?? [],
            'status' => $this->status,
            'admin_notes' => $this->admin_notes,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
