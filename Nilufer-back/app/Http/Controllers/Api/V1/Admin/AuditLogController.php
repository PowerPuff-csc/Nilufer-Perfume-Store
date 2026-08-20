<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $logs = AuditLog::query()
            ->orderByDesc('created_at')
            ->paginate(50);

        return ApiResponse::paginated($logs, \App\Http\Resources\Admin\AuditLogResource::class);
    }
}
