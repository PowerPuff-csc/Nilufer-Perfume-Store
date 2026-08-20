<?php

namespace App\Enums;

enum ProductionBatchStatus: string
{
    case Draft = 'draft';
    case InProgress = 'in_progress';
    case Completed = 'completed';
    case Voided = 'voided';
}
