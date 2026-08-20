<?php

namespace App\Http\Middleware;

use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return ApiResponse::error('Unauthenticated.', 401);
        }

        if ($user->isOwner()) {
            return $next($request);
        }

        if (! $user->hasRole(...$roles)) {
            return ApiResponse::error('Forbidden. Insufficient role.', 403);
        }

        return $next($request);
    }
}
