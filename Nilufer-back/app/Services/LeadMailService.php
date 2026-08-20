<?php

namespace App\Services;

use App\Mail\StorefrontLeadMail;
use App\Support\StoreSettings;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class LeadMailService
{
    /**
     * @param  array<string, mixed>  $fields
     */
    public function notify(string $heading, array $fields): void
    {
        $to = StoreSettings::string('contact_email') ?: config('mail.from.address');
        if (! $to) {
            return;
        }

        try {
            Mail::to($to)->queue(new StorefrontLeadMail($heading, $fields));
        } catch (Throwable $exception) {
            Log::warning('Lead mail failed', [
                'heading' => $heading,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}
