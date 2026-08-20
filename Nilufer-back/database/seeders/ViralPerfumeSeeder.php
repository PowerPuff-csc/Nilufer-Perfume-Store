<?php

namespace Database\Seeders;

use App\Models\ViralPerfume;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;

class ViralPerfumeSeeder extends Seeder
{
    public function run(): void
    {
        $path = database_path('data/viral-perfumes.json');
        if (! File::exists($path)) {
            return;
        }

        $items = json_decode(File::get($path), true);
        if (! is_array($items)) {
            return;
        }

        foreach ($items as $index => $item) {
            $slug = (string) ($item['slug'] ?? '');
            if ($slug === '') {
                continue;
            }

            $gender = (string) ($item['gender'] ?? 'unisex');
            $brand = (string) ($item['brand'] ?? 'House');
            $name = (string) ($item['name'] ?? $slug);
            $audience = match ($gender) {
                'men' => "a men's fragrance",
                'women' => "a women's fragrance",
                default => 'a unisex fragrance',
            };

            ViralPerfume::query()->updateOrCreate(
                ['slug' => $slug],
                [
                    'brand' => $brand,
                    'name' => $name,
                    'gender' => $gender,
                    'fragrance_family' => $item['fragranceFamily'] ?? $item['fragrance_family'] ?? null,
                    'top_notes' => $item['topNotes'] ?? $item['top_notes'] ?? [],
                    'heart_notes' => $item['heartNotes'] ?? $item['heart_notes'] ?? [],
                    'base_notes' => $item['baseNotes'] ?? $item['base_notes'] ?? [],
                    'description' => $item['description'] ?? "{$name} is {$audience} by {$brand}, presented in NİLÜFER's popular perfume catalogue for discovery.",
                    'image' => $item['image'] ?? "/images/perfumes/popular/{$slug}.webp",
                    'trending' => (bool) ($item['trending'] ?? false),
                    'featured' => (bool) ($item['featured'] ?? false),
                    'available' => (bool) ($item['available'] ?? true),
                    'source' => $item['source'] ?? 'third-party',
                    'inspired_by' => $item['inspiredBy'] ?? $item['inspired_by'] ?? null,
                    'sort_order' => $item['sortOrder'] ?? $item['sort_order'] ?? $index,
                ],
            );
        }
    }
}
