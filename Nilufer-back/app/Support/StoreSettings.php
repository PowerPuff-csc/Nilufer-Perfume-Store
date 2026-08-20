<?php

namespace App\Support;

use App\Models\SiteSetting;

class StoreSettings
{
    public static function number(string $key, float $default = 0): float
    {
        $row = SiteSetting::query()->where('key', $key)->first();
        if (! $row) {
            return $default;
        }

        $value = $row->value;
        if (is_array($value)) {
            return (float) ($value['amount'] ?? $value['value'] ?? 0);
        }

        return is_numeric($value) ? (float) $value : $default;
    }

    public static function string(string $key, ?string $default = null): ?string
    {
        $row = SiteSetting::query()->where('key', $key)->first();
        if (! $row) {
            return $default;
        }

        $value = $row->value;
        if (is_array($value)) {
            $resolved = $value['value'] ?? $value['email'] ?? reset($value);

            return $resolved !== false ? (string) $resolved : $default;
        }

        return $value !== null ? (string) $value : $default;
    }

    public static function boolean(string $key, bool $default = false): bool
    {
        $row = SiteSetting::query()->where('key', $key)->first();
        if (! $row) {
            return $default;
        }

        $value = $row->value;
        if (is_array($value)) {
            $value = $value['value'] ?? $value['enabled'] ?? reset($value);
        }

        return filter_var($value, FILTER_VALIDATE_BOOL);
    }
}
