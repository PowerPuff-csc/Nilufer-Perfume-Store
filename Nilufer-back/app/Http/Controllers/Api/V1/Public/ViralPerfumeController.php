<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\ViralPerfumeResource;
use App\Models\ViralPerfume;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class ViralPerfumeController extends Controller
{
    public function index(): JsonResponse
    {
        $items = ViralPerfume::query()
            ->available()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return ApiResponse::success(ViralPerfumeResource::collection($items));
    }

    public function show(string $slug): JsonResponse
    {
        $perfume = ViralPerfume::query()
            ->available()
            ->where('slug', $slug)
            ->firstOrFail();

        return ApiResponse::success(new ViralPerfumeResource($perfume));
    }
}
