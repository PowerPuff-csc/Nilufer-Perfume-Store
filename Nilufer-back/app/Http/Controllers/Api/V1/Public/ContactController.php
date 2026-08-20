<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\Public\ContactRequest;
use App\Models\ContactMessage;
use App\Services\LeadMailService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class ContactController extends Controller
{
    public function __construct(private LeadMailService $leads) {}

    public function store(ContactRequest $request): JsonResponse
    {
        $message = ContactMessage::query()->create([
            ...$request->validated(),
            'status' => 'new',
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        $this->leads->notify('NİLÜFER · Contact message', [
            'Name' => $message->name,
            'Email' => $message->email,
            'Phone' => $message->phone,
            'Subject' => $message->subject,
            'Message' => $message->message,
        ]);

        return ApiResponse::message('Thank you. Your message has been received.', 201);
    }
}
