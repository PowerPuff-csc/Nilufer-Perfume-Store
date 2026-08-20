<?php

namespace App\Models;

use App\Concerns\HasPublicId;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Fillable([
    'slug',
    'brand',
    'name',
    'gender',
    'fragrance_family',
    'top_notes',
    'heart_notes',
    'base_notes',
    'description',
    'image',
    'trending',
    'featured',
    'available',
    'source',
    'inspired_by',
    'sort_order',
])]
class ViralPerfume extends Model
{
    use HasPublicId, SoftDeletes;

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    protected function casts(): array
    {
        return [
            'top_notes' => 'array',
            'heart_notes' => 'array',
            'base_notes' => 'array',
            'trending' => 'boolean',
            'featured' => 'boolean',
            'available' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function scopeAvailable(Builder $query): Builder
    {
        return $query->where('available', true);
    }
}
