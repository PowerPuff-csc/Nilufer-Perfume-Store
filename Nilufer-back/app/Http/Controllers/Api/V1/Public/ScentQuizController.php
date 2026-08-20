<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\Public\ScentQuizRequest;
use App\Models\ScentQuizSubmission;
use App\Services\LeadMailService;
use App\Services\ScentQuizService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class ScentQuizController extends Controller
{
    public function __construct(
        private ScentQuizService $quiz,
        private LeadMailService $leads,
    ) {}

    public function store(ScentQuizRequest $request): JsonResponse
    {
        $answers = $request->validated('answers');
        $recommendation = $this->quiz->recommend($answers);

        ScentQuizSubmission::query()->create([
            'answers' => $answers,
            'email' => $request->validated('email'),
            'status' => 'new',
            'recommendation_slug' => $recommendation['slug'] ?? null,
            'user_id' => $request->user()?->id,
            'session_identifier' => $request->hasSession() ? $request->session()->getId() : null,
        ]);

        $this->leads->notify('NİLÜFER · Scent quiz', [
            'Email' => $request->validated('email'),
            'Answers' => json_encode($answers),
            'Recommendation' => $recommendation['slug'] ?? null,
        ]);

        return ApiResponse::success([
            'message' => 'Your quiz responses have been saved.',
            'recommendation' => $recommendation,
        ], null, 201);
    }
}
