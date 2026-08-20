<?php

namespace App\Services;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;

class LocaleService
{
    public function current(): string
    {
        return app()->getLocale();
    }

    public function fallback(): string
    {
        return config('nilufer.default_locale', 'en');
    }

    /**
     * @param  Collection<int, Model>|null  $translations
     */
    public function pickTranslation(?Collection $translations, ?string $locale = null): ?Model
    {
        if (! $translations || $translations->isEmpty()) {
            return null;
        }

        $locale ??= $this->current();
        $fallback = $this->fallback();

        return $translations->firstWhere('locale', $locale)
            ?? $translations->firstWhere('locale', $fallback)
            ?? $translations->first();
    }
}
