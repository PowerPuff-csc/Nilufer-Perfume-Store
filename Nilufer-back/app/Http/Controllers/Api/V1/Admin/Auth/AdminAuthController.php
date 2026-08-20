<?php

namespace App\Http\Controllers\Api\V1\Admin\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\AdminLoginRequest;
use App\Http\Resources\UserResource;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Laravel\Fortify\Contracts\TwoFactorAuthenticationProvider;
use Laravel\Fortify\Fortify;

class AdminAuthController extends Controller
{
    public function login(AdminLoginRequest $request): JsonResponse
    {
        $user = \App\Models\User::where('email', $request->validated('email'))->first();

        if (! $user || ! Hash::check($request->validated('password'), $user->password)) {
            return ApiResponse::error('Invalid credentials.', 422);
        }

        if (! $user->is_active) {
            return ApiResponse::error('Your account is inactive.', 403);
        }

        if (! $user->isStaff()) {
            return ApiResponse::error('Customer accounts cannot access the admin API.', 403);
        }

        if ($user->hasEnabledTwoFactorAuthentication()) {
            $code = (string) $request->validated('code', '');
            $provider = app(TwoFactorAuthenticationProvider::class);
            $secret = Fortify::currentEncrypter()->decrypt($user->two_factor_secret);
            $validTotp = $code !== '' && $provider->verify($secret, $code);
            $validRecovery = $code !== '' && collect($user->recoveryCodes())->contains($code);

            if ($validRecovery) {
                $user->replaceRecoveryCode($code);
            }

            if (! $validTotp && ! $validRecovery) {
                return ApiResponse::error('A valid authenticator code is required.', 403);
            }
        }

        $user->update(['last_login_at' => now()]);

        $token = $user->createToken('desktop-admin', ['admin:*'])->plainTextToken;

        return ApiResponse::success([
            'user' => new UserResource($user->load('role.permissions')),
            'token' => $token,
            'token_type' => 'Bearer',
        ], 'Admin login successful.');
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return ApiResponse::message('Token revoked.');
    }

    public function logoutAll(Request $request): JsonResponse
    {
        $request->user()->tokens()->delete();

        return ApiResponse::message('All tokens revoked.');
    }

    public function me(Request $request): JsonResponse
    {
        return ApiResponse::success(new UserResource($request->user()->load('role.permissions')));
    }
}
