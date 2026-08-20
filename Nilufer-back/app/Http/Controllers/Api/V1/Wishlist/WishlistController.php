<?php

namespace App\Http\Controllers\Api\V1\Wishlist;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicProductResource;
use App\Models\Product;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WishlistController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $products = Product::query()
            ->publiclyVisible()
            ->whereHas('wishlistItems', fn ($q) => $q->where('user_id', $request->user()->id))
            ->with(['translations', 'images', 'fragranceNotes'])
            ->get();

        return ApiResponse::success(PublicProductResource::collection($products));
    }

    public function store(Request $request, Product $product): JsonResponse
    {
        abort_unless($product->status->value === 'active', 404);

        $request->user()->wishlistItems()->firstOrCreate(['product_id' => $product->id]);

        return ApiResponse::message('Added to wishlist.', 201);
    }

    public function destroy(Request $request, Product $product): JsonResponse
    {
        $request->user()->wishlistItems()->where('product_id', $product->id)->delete();

        return ApiResponse::message('Removed from wishlist.');
    }
}
