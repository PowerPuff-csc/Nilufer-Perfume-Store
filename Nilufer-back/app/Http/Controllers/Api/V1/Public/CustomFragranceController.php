<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\Public\StoreCustomFragranceRequest;
use App\Http\Resources\CustomFragranceRequestResource;
use App\Models\CustomFragranceRequest;
use App\Services\LeadMailService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class CustomFragranceController extends Controller
{
    public function __construct(private LeadMailService $leads) {}

    public function store(StoreCustomFragranceRequest $request): JsonResponse
    {
        $data = $request->validated();

        $record = CustomFragranceRequest::query()->create([
            'user_id' => $request->user()?->id,
            'name' => $data['name'],
            'recipient' => $data['recipient'] ?? null,
            'email' => $data['email'] ?? $request->user()?->email,
            'moods' => $data['moods'] ?? [],
            'families' => $data['families'] ?? [],
            'top_notes' => $data['topNotes'] ?? [],
            'heart_notes' => $data['heartNotes'] ?? [],
            'base_notes' => $data['baseNotes'] ?? [],
            'intensity' => $data['intensity'] ?? null,
            'occasions' => $data['occasions'] ?? [],
            'memory' => $data['memory'] ?? null,
            'bottle_options' => $data['bottleOptions'] ?? [],
            'status' => 'new',
        ]);

        $this->leads->notify('NİLÜFER · Custom fragrance request', [
            'Name' => $record->name,
            'Recipient' => $record->recipient,
            'Email' => $record->email,
            'Families' => $record->families,
            'Top notes' => $record->top_notes,
            'Heart notes' => $record->heart_notes,
            'Base notes' => $record->base_notes,
            'Intensity' => $record->intensity,
            'Memory' => $record->memory,
        ]);

        return ApiResponse::success(
            new CustomFragranceRequestResource($record),
            'The atelier has received your composition request.',
            201,
        );
    }
}
