<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\Collection;
use App\Services\CatalogueService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CollectionController extends AdminResourceController
{
    public function __construct(private CatalogueService $catalogue) {}

    protected function modelClass(): string
    {
        return Collection::class;
    }

    protected function resourceClass(): string
    {
        return GenericAdminResource::class;
    }

    public function index(Request $request): JsonResponse
    {
        $query = Collection::query()->with('translations')->orderBy('sort_order');

        return ApiResponse::paginated(
            $query->paginate((int) $request->input('per_page', 100)),
            GenericAdminResource::class
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'slug' => ['nullable', 'string', 'max:255'],
            'is_active' => ['sometimes', 'boolean'],
            'locale' => ['nullable', 'string', 'max:10'],
        ]);

        $collection = $this->catalogue->saveCollection($data);

        return ApiResponse::success(new GenericAdminResource($collection), 'Collection created.', 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $collection = Collection::query()->where('slug', $id)->orWhere('id', $id)->firstOrFail();
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'slug' => ['nullable', 'string', 'max:255'],
            'is_active' => ['sometimes', 'boolean'],
            'locale' => ['nullable', 'string', 'max:10'],
        ]);

        $record = $this->catalogue->saveCollection($data, $collection);

        return ApiResponse::success(new GenericAdminResource($record), 'Collection updated.');
    }
}
