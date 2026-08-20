<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\ScentQuizSubmission;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ScentQuizSubmissionController extends Controller
{
    public function index(): JsonResponse
    {
        $submissions = ScentQuizSubmission::query()
            ->orderByDesc('created_at')
            ->paginate(30);

        return response()->json([
            'data' => $submissions->getCollection()->map(fn (ScentQuizSubmission $item) => [
                'id' => $item->public_id,
                'email' => $item->email,
                'status' => $item->status ?? 'new',
                'recommendation_slug' => $item->recommendation_slug,
                'answers' => $item->answers,
                'user_id' => $item->user_id,
                'created_at' => $item->created_at?->toIso8601String(),
            ])->values(),
            'meta' => [
                'total' => $submissions->total(),
                'current_page' => $submissions->currentPage(),
                'last_page' => $submissions->lastPage(),
            ],
        ]);
    }

    public function update(Request $request, ScentQuizSubmission $scentQuizSubmission): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:new,contacted,converted,archived'],
        ]);

        $scentQuizSubmission->update($validated);

        return ApiResponse::success([
            'id' => $scentQuizSubmission->public_id,
            'status' => $scentQuizSubmission->status,
        ], 'Quiz lead updated.');
    }
}
