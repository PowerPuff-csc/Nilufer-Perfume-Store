<?php

namespace App\Enums;

enum InventoryItemType: string
{
    case FinishedPerfume = 'finished_perfume';
    case Ingredient = 'ingredient';
    case Bottle = 'bottle';
    case Packaging = 'packaging';
}
