<?php

namespace App\Enums;

enum OrderSource: string
{
    case Website = 'website';
    case Desktop = 'desktop';
    case Instagram = 'instagram';
    case Whatsapp = 'whatsapp';
    case Manual = 'manual';
}
