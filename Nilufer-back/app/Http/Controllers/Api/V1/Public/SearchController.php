<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicProductResource;
use App\Http\Resources\ViralPerfumeResource;
use App\Models\Product;
use App\Models\ViralPerfume;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $query = trim((string) $request->input('q', ''));

        if (mb_strlen($query) < 2) {
            return ApiResponse::success([
                'products' => [],
                'viralPerfumes' => [],
            ]);
        }

        $query = mb_substr($query, 0, 80);
        $like = '%'.addcslashes($query, '%_\\').'%';

        $products = Product::query()
            ->publiclyVisible()
            ->with(['translations', 'images', 'fragranceNotes', 'variants'])
            ->where(function ($builder) use ($like) {
                $builder->where('slug', 'like', $like)
                    ->orWhereHas('translations', function ($q) use ($like) {
                        $q->where('name', 'like', $like)
                            ->orWhere('short_description', 'like', $like)
                            ->orWhere('description', 'like', $like);
                    });
            })
            ->orderBy('sort_order')
            ->limit(24)
            ->get();

        $viral = ViralPerfume::query()
            ->available()
            ->where(function ($builder) use ($like) {
                $builder->where('slug', 'like', $like)
                    ->orWhere('name', 'like', $like)
                    ->orWhere('brand', 'like', $like)
                    ->orWhere('fragrance_family', 'like', $like);
            })
            ->orderBy('sort_order')
            ->limit(16)
            ->get();

        return ApiResponse::success([
            'products' => PublicProductResource::collection($products)->resolve(),
            'viralPerfumes' => ViralPerfumeResource::collection($viral)->resolve(),
        ]);
    }
}
