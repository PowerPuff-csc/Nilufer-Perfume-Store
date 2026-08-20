<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\CustomFragranceRequestResource;
use App\Models\CustomFragranceRequest;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomFragranceRequestController extends Controller
{
    public function index(): JsonResponse
    {
        $requests = CustomFragranceRequest::query()
            ->orderByDesc('created_at')
            ->paginate(30);

        return ApiResponse::paginated($requests, CustomFragranceRequestResource::class);
    }

    public function show(CustomFragranceRequest $customFragranceRequest): JsonResponse
    {
        return ApiResponse::success(new CustomFragranceRequestResource($customFragranceRequest));
    }

    public function update(Request $request, CustomFragranceRequest $customFragranceRequest): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:new,reviewed,in_progress,completed,archived'],
            'admin_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $customFragranceRequest->update($validated);

        return ApiResponse::success(
            new CustomFragranceRequestResource($customFragranceRequest->fresh()),
            'Request updated.',
        );
    }
}
