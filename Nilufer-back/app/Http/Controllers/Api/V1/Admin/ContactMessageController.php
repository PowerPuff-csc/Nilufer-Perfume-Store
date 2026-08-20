<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ContactMessageController extends Controller
{
    public function index(): JsonResponse
    {
        $messages = ContactMessage::query()
            ->orderByDesc('created_at')
            ->paginate(30);

        return response()->json([
            'data' => $messages->getCollection()->map(fn (ContactMessage $message) => [
                'id' => $message->id,
                'name' => $message->name,
                'email' => $message->email,
                'phone' => $message->phone,
                'subject' => $message->subject,
                'message' => $message->message,
                'status' => $message->status,
                'replied_at' => $message->replied_at?->toIso8601String(),
                'created_at' => $message->created_at?->toIso8601String(),
            ])->values(),
            'meta' => [
                'total' => $messages->total(),
                'current_page' => $messages->currentPage(),
                'last_page' => $messages->lastPage(),
            ],
        ]);
    }

    public function update(Request $request, ContactMessage $contactMessage): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:new,read,replied,archived'],
        ]);

        $contactMessage->update([
            'status' => $validated['status'],
            'replied_at' => $validated['status'] === 'replied' ? now() : $contactMessage->replied_at,
            'replied_by' => $validated['status'] === 'replied' ? $request->user()?->id : $contactMessage->replied_by,
        ]);

        return ApiResponse::success([
            'id' => $contactMessage->id,
            'status' => $contactMessage->status,
        ], 'Contact message updated.');
    }
}
