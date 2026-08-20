<?php

namespace App\Providers;

use Carbon\CarbonImmutable;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureRateLimiting();

        ResetPassword::createUrlUsing(function (object $notifiable, string $token): string {
            $email = urlencode((string) $notifiable->getEmailForPasswordReset());

            return rtrim((string) config('nilufer.frontend_url'), '/').'/reset-password?token='.$token.'&email='.$email;
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }

    protected function configureRateLimiting(): void
    {
        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(60)->by($request->user()?->id ?: $request->ip()));

        RateLimiter::for('search', fn (Request $request) => Limit::perMinute(20)->by($request->ip()));

        RateLimiter::for('customer-login', fn (Request $request) => Limit::perMinute(5)->by($request->input('email').'|'.$request->ip()));

        RateLimiter::for('customer-register', fn (Request $request) => Limit::perMinute(3)->by($request->ip()));

        RateLimiter::for('admin-login', fn (Request $request) => Limit::perMinute(5)->by($request->input('email').'|'.$request->ip()));

        RateLimiter::for('password-reset', fn (Request $request) => Limit::perMinute(3)->by($request->input('email').'|'.$request->ip()));

        RateLimiter::for('order-tracking', fn (Request $request) => Limit::perMinute(5)->by($request->ip()));

        RateLimiter::for('contact', fn (Request $request) => Limit::perMinute(3)->by($request->ip()));

        RateLimiter::for('custom-fragrance', fn (Request $request) => Limit::perMinute(3)->by($request->ip()));

        RateLimiter::for('checkout', fn (Request $request) => Limit::perMinute(8)->by($request->ip()));

        RateLimiter::for('cart', fn (Request $request) => Limit::perMinute(40)->by($request->ip()));
    }
}
