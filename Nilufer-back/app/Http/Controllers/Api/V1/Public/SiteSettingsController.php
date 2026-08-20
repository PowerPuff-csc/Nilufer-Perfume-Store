<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class SiteSettingsController extends Controller
{
    public function publicSettings(): JsonResponse
    {
        $settings = SiteSetting::query()
            ->publicKeys()
            ->pluck('value', 'key');

        $settings['payments'] = app(\App\Services\PaymentGatewayService::class)->availableMethods();
        $settings['lebanon_regions'] = config('nilufer.lebanon_regions');

        return ApiResponse::success($settings);
    }
}
