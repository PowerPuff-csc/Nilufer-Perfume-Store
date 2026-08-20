<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\ViralPerfume;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ViralPerfumeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = ViralPerfume::query()->orderBy('sort_order')->orderByDesc('id');

        $search = trim((string) $request->input('search', ''));
        if ($search !== '') {
            $query->where(function ($builder) use ($search) {
                $builder->where('name', 'like', "%{$search}%")
                    ->orWhere('brand', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if ($request->filled('gender')) {
            $query->where('gender', $request->input('gender'));
        }

        return ApiResponse::paginated(
            $query->paginate((int) $request->input('per_page', 50)),
            GenericAdminResource::class,
        );
    }

    public function store(Request $request): JsonResponse
    {
        $perfume = ViralPerfume::query()->create($this->payload($request, true));

        return ApiResponse::success(new GenericAdminResource($perfume), 'Viral perfume created.', 201);
    }

    public function show(string $viral_perfume): JsonResponse
    {
        return ApiResponse::success(new GenericAdminResource($this->find($viral_perfume)));
    }

    public function update(Request $request, string $viral_perfume): JsonResponse
    {
        $perfume = $this->find($viral_perfume);
        $perfume->update($this->payload($request, false, $perfume));

        return ApiResponse::success(new GenericAdminResource($perfume->fresh()), 'Viral perfume updated.');
    }

    public function destroy(string $viral_perfume): JsonResponse
    {
        $this->find($viral_perfume)->delete();

        return ApiResponse::message('Viral perfume deleted.');
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Request $request, bool $creating, ?ViralPerfume $existing = null): array
    {
        $data = $request->validate([
            'name' => [$creating ? 'required' : 'sometimes', 'string', 'max:255'],
            'brand' => [$creating ? 'required' : 'sometimes', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255'],
            'gender' => [$creating ? 'required' : 'sometimes', 'in:men,women,unisex'],
            'fragrance_family' => ['nullable', 'string', 'max:80'],
            'top_notes' => ['nullable'],
            'heart_notes' => ['nullable'],
            'base_notes' => ['nullable'],
            'description' => ['nullable', 'string'],
            'image' => ['nullable', 'string', 'max:2000'],
            'trending' => ['sometimes', 'boolean'],
            'featured' => ['sometimes', 'boolean'],
            'available' => ['sometimes', 'boolean'],
            'source' => ['nullable', 'in:third-party,house,inspired'],
            'inspired_by' => ['nullable', 'string', 'max:255'],
            'sort_order' => ['sometimes', 'integer'],
        ]);

        $name = $data['name'] ?? $existing?->name ?? 'perfume';
        $slug = $data['slug'] ?? $existing?->slug ?? Str::slug($name);

        return [
            'slug' => $slug,
            'brand' => $data['brand'] ?? $existing?->brand,
            'name' => $name,
            'gender' => $data['gender'] ?? $existing?->gender ?? 'unisex',
            'fragrance_family' => $data['fragrance_family'] ?? $existing?->fragrance_family,
            'top_notes' => $this->notes($data['top_notes'] ?? $existing?->top_notes),
            'heart_notes' => $this->notes($data['heart_notes'] ?? $existing?->heart_notes),
            'base_notes' => $this->notes($data['base_notes'] ?? $existing?->base_notes),
            'description' => $data['description'] ?? $existing?->description,
            'image' => $data['image'] ?? $existing?->image ?? '/images/perfumes/popular/'.$slug.'.webp',
            'trending' => $data['trending'] ?? $existing?->trending ?? false,
            'featured' => $data['featured'] ?? $existing?->featured ?? false,
            'available' => $data['available'] ?? $existing?->available ?? true,
            'source' => $data['source'] ?? $existing?->source ?? 'third-party',
            'inspired_by' => $data['inspired_by'] ?? $existing?->inspired_by,
            'sort_order' => $data['sort_order'] ?? $existing?->sort_order ?? 0,
        ];
    }

    /**
     * @param  mixed  $value
     * @return list<string>
     */
    private function notes(mixed $value): array
    {
        if (is_array($value)) {
            return array_values(array_filter(array_map(static fn ($item) => trim((string) $item), $value)));
        }

        if (! is_string($value) || trim($value) === '') {
            return [];
        }

        return array_values(array_filter(array_map('trim', explode(',', $value))));
    }

    private function find(string $id): ViralPerfume
    {
        return ViralPerfume::query()
            ->where(function ($query) use ($id) {
                $query->where('slug', $id)
                    ->orWhere('public_id', $id)
                    ->orWhere('id', $id);
            })
            ->firstOrFail();
    }
}
