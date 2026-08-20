<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Enums\ProductStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\PublicCategoryResource;
use App\Http\Resources\PublicCollectionResource;
use App\Http\Resources\PublicProductResource;
use App\Models\Category;
use App\Models\Collection;
use App\Models\Product;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CatalogueController extends Controller
{
    public function categories(): JsonResponse
    {
        $categories = Category::query()
            ->where('is_active', true)
            ->with('translations')
            ->orderBy('sort_order')
            ->get();

        return ApiResponse::success(PublicCategoryResource::collection($categories));
    }

    public function collections(): JsonResponse
    {
        $collections = Collection::query()
            ->where('is_active', true)
            ->with('translations')
            ->orderBy('sort_order')
            ->get();

        return ApiResponse::success(PublicCollectionResource::collection($collections));
    }

    public function products(Request $request): JsonResponse
    {
        $query = $this->publicProductQuery($request);

        $paginator = $query->paginate((int) $request->input('per_page', 15));

        return ApiResponse::paginated($paginator, PublicProductResource::class);
    }

    public function featuredProducts(Request $request): JsonResponse
    {
        $request->merge(['featured' => true]);

        $products = $this->publicProductQuery($request)
            ->limit((int) $request->input('limit', 12))
            ->get();

        return ApiResponse::success(PublicProductResource::collection($products));
    }

    public function showProduct(string $slug): JsonResponse
    {
        $product = $this->publicProductQuery(new Request)
            ->where('slug', $slug)
            ->firstOrFail();

        return ApiResponse::success(new PublicProductResource($product));
    }

    private function publicProductQuery(Request $request)
    {
        $query = Product::query()
            ->where('status', ProductStatus::Active)
            ->whereNotNull('published_at')
            ->where('published_at', '<=', now())
            ->with(['translations', 'images', 'fragranceNotes', 'variants']);

        if ($request->filled('category')) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $request->input('category')));
        }

        if ($request->filled('collection')) {
            $query->whereHas('collections', fn ($q) => $q->where('slug', $request->input('collection')));
        }

        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        if ($request->filled('fragrance_note')) {
            $query->whereHas('fragranceNotes', fn ($q) => $q->where('slug', $request->input('fragrance_note')));
        }

        if ($request->filled('price_min') || $request->filled('price_max')) {
            $query->whereHas('variants', function ($q) use ($request) {
                $q->where('is_active', true);
                if ($request->filled('price_min')) {
                    $q->where('price', '>=', $request->input('price_min'));
                }
                if ($request->filled('price_max')) {
                    $q->where('price', '<=', $request->input('price_max'));
                }
            });
        }

        $sort = $request->input('sort', 'sort_order');
        $direction = $request->input('direction', 'asc') === 'desc' ? 'desc' : 'asc';

        match ($sort) {
            'newest' => $query->orderByDesc('published_at'),
            'name' => $query->orderBy('slug', $direction),
            default => $query->orderBy('sort_order', $direction)->orderBy('published_at', 'desc'),
        };

        return $query;
    }
}
