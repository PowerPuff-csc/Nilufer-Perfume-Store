<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocaleFromHeader
{
    public function handle(Request $request, Closure $next): Response
    {
        $locale = $request->header('X-Locale', config('nilufer.default_locale', 'en'));
        $supported = config('nilufer.supported_locales', ['en']);

        if (! in_array($locale, $supported, true)) {
            $locale = config('nilufer.default_locale', 'en');
        }

        app()->setLocale($locale);

        return $next($request);
    }
}
