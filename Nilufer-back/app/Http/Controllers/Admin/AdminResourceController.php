<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

abstract class AdminResourceController extends Controller
{
    abstract protected function modelClass(): string;

    abstract protected function resourceClass(): string;

    protected function searchableColumns(): array
    {
        return [];
    }

    public function index(Request $request): JsonResponse
    {
        /** @var class-string<Model> $model */
        $model = $this->modelClass();
        $query = $model::query()->orderByDesc('id');

        if ($request->filled('search') && $this->searchableColumns()) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                foreach ($this->searchableColumns() as $column) {
                    $q->orWhere($column, 'like', "%{$search}%");
                }
            });
        }

        $paginator = $query->paginate((int) $request->input('per_page', 25));
        $resource = $this->resourceClass();

        return ApiResponse::paginated($paginator, $resource);
    }

    public function show(string $id): JsonResponse
    {
        $model = $this->findModel($id);
        $resource = $this->resourceClass();

        return ApiResponse::success(new $resource($model));
    }

    public function store(Request $request): JsonResponse
    {
        /** @var class-string<Model> $model */
        $model = $this->modelClass();
        $record = $model::query()->create($request->validate($this->storeRules()));
        $resource = $this->resourceClass();

        return ApiResponse::success(new $resource($record), 'Created.', 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $record = $this->findModel($id);
        $record->update($request->validate($this->updateRules()));
        $resource = $this->resourceClass();

        return ApiResponse::success(new $resource($record->fresh()));
    }

    public function destroy(string $id): JsonResponse
    {
        $record = $this->findModel($id);

        $status = $record->getAttribute('status');
        if ($status !== null) {
            $value = $status instanceof \BackedEnum ? $status->value : (string) $status;

            if (in_array($value, $this->protectedStatuses(), true)) {
                return ApiResponse::error(
                    'Posted or completed documents cannot be deleted. Void or cancel them instead.',
                    409
                );
            }
        }

        $record->delete();

        return ApiResponse::message('Deleted.');
    }

    /**
     * @return list<string>
     */
    protected function protectedStatuses(): array
    {
        return [
            'posted',
            'completed',
            'received',
            'partially_received',
            'ordered',
            'shipped',
            'delivered',
            'processing',
            'confirmed',
            'fulfilled',
            'processed',
            'paid',
            'in_progress',
            'active',
        ];
    }

    protected function findModel(string $id): Model
    {
        /** @var class-string<Model> $model */
        $model = $this->modelClass();
        $instance = new $model;

        $key = $instance->getRouteKeyName();

        return $model::query()->where($key, $id)->firstOrFail();
    }

    protected function storeRules(): array
    {
        return [];
    }

    protected function updateRules(): array
    {
        return $this->storeRules();
    }
}
