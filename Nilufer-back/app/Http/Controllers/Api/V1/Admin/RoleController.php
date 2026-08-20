<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\RoleResource;
use App\Models\Permission;
use App\Models\Role;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RoleController extends AdminResourceController
{
    protected function modelClass(): string
    {
        return Role::class;
    }

    protected function resourceClass(): string
    {
        return RoleResource::class;
    }

    protected function searchableColumns(): array
    {
        return ['name', 'label'];
    }

    public function index(Request $request): JsonResponse
    {
        $query = Role::query()->with('permissions')->orderBy('id');

        return ApiResponse::paginated(
            $query->paginate((int) $request->input('per_page', 50)),
            RoleResource::class
        );
    }

    public function show(string $id): JsonResponse
    {
        $role = Role::query()->with('permissions')->findOrFail($id);

        return ApiResponse::success(new RoleResource($role));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->storeRules());
        $permissionIds = $data['permission_ids'] ?? [];
        unset($data['permission_ids']);
        $role = Role::query()->create($data);
        $this->syncPermissions($role, $permissionIds);

        return ApiResponse::success(new RoleResource($role->load('permissions')), 'Role created.', 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $role = Role::query()->findOrFail($id);
        $data = $request->validate($this->updateRules());
        $permissionIds = $data['permission_ids'] ?? null;
        unset($data['permission_ids']);
        $role->update($data);

        if ($permissionIds !== null) {
            $this->syncPermissions($role, $permissionIds);
        }

        return ApiResponse::success(new RoleResource($role->fresh('permissions')), 'Role updated.');
    }

    protected function storeRules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100', 'unique:roles,name'],
            'label' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'permission_ids' => ['nullable', 'array'],
            'permission_ids.*' => ['integer', 'exists:permissions,id'],
        ];
    }

    protected function updateRules(): array
    {
        return [
            'name' => ['sometimes', 'string', 'max:100'],
            'label' => ['sometimes', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'permission_ids' => ['nullable', 'array'],
            'permission_ids.*' => ['integer', 'exists:permissions,id'],
        ];
    }

    /**
     * @param  list<int>  $permissionIds
     */
    private function syncPermissions(Role $role, array $permissionIds): void
    {
        $ids = Permission::query()->whereIn('id', $permissionIds)->pluck('id');
        $role->permissions()->sync($ids);
    }
}
