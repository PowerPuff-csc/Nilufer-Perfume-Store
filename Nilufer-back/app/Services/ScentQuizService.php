<?php

namespace App\Services;

use App\Models\Product;

class ScentQuizService
{
    private const SLUGS = [
        'soft' => 'bella-donna',
        'deep' => 'eterna',
        'fresh' => 'nerolli',
        'romantic' => 'amaranta',
    ];

    /**
     * @param  array<string, mixed>  $answers
     * @return array{type: string, slug: string, name: string}|null
     */
    public function recommend(array $answers): ?array
    {
        $values = array_values(array_filter($answers, fn ($value) => is_string($value) && $value !== ''));
        $counts = $values === [] ? [] : array_count_values($values);
        foreach (['moment', 'world', 'signature', 'season', 'intensity'] as $key) {
            if (! empty($answers[$key]) && is_string($answers[$key])) {
                $counts[$answers[$key]] = ($counts[$answers[$key]] ?? 0) + 1;
            }
        }
        arsort($counts);
        $type = array_key_first($counts) ?: 'soft';
        $slug = self::SLUGS[$type] ?? 'bella-donna';

        $product = Product::query()
            ->where('slug', $slug)
            ->publiclyVisible()
            ->with('translations')
            ->first();

        if (! $product) {
            return null;
        }

        $translation = app(LocaleService::class)->pickTranslation($product->translations);

        return [
            'type' => $type,
            'slug' => $product->slug,
            'name' => $translation?->name ?? $product->slug,
        ];
    }
}
