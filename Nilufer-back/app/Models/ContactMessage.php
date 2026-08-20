<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'name',
    'email',
    'phone',
    'subject',
    'message',
    'status',
    'ip_address',
    'user_agent',
    'replied_at',
    'replied_by',
])]
class ContactMessage extends Model
{
    public function repliedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'replied_by');
    }

    protected function casts(): array
    {
        return [
            'replied_at' => 'datetime',
        ];
    }
}
