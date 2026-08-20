<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\Category;
use App\Services\CatalogueService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CategoryController extends AdminResourceController
{
    public function __construct(private CatalogueService $catalogue) {}

    protected function modelClass(): string
    {
        return Category::class;
    }

    protected function resourceClass(): string
    {
        return GenericAdminResource::class;
    }

    public function index(Request $request): JsonResponse
    {
        $query = Category::query()->with('translations')->orderBy('sort_order');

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
            'parent_id' => ['nullable', 'exists:categories,id'],
            'is_active' => ['sometimes', 'boolean'],
            'locale' => ['nullable', 'string', 'max:10'],
        ]);

        $category = $this->catalogue->saveCategory($data);

        return ApiResponse::success(new GenericAdminResource($category), 'Category created.', 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $category = Category::query()->where('slug', $id)->orWhere('id', $id)->firstOrFail();
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'slug' => ['nullable', 'string', 'max:255'],
            'parent_id' => ['nullable', 'exists:categories,id'],
            'is_active' => ['sometimes', 'boolean'],
            'locale' => ['nullable', 'string', 'max:10'],
        ]);

        $record = $this->catalogue->saveCategory($data, $category);

        return ApiResponse::success(new GenericAdminResource($record), 'Category updated.');
    }
}
