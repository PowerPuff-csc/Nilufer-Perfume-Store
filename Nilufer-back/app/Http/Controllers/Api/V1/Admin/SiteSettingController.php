<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SiteSettingController extends Controller
{
    public function index(): JsonResponse
    {
        return ApiResponse::success(SiteSetting::all());
    }

    public function update(Request $request): JsonResponse
    {
        foreach ($request->input('settings', []) as $setting) {
            SiteSetting::query()->updateOrCreate(
                ['key' => $setting['key']],
                ['value' => $setting['value'], 'group_name' => $setting['group_name'] ?? null]
            );
        }

        return ApiResponse::message('Settings updated.');
    }
}
