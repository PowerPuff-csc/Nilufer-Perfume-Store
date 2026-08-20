<?php

namespace App\Models;

use App\Concerns\HasPublicId;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id',
    'name',
    'recipient',
    'email',
    'moods',
    'families',
    'top_notes',
    'heart_notes',
    'base_notes',
    'intensity',
    'occasions',
    'memory',
    'bottle_options',
    'status',
    'admin_notes',
])]
class CustomFragranceRequest extends Model
{
    use HasPublicId;

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getRouteKeyName(): string
    {
        return 'public_id';
    }

    protected function casts(): array
    {
        return [
            'moods' => 'array',
            'families' => 'array',
            'top_notes' => 'array',
            'heart_notes' => 'array',
            'base_notes' => 'array',
            'occasions' => 'array',
            'bottle_options' => 'array',
        ];
    }
}
