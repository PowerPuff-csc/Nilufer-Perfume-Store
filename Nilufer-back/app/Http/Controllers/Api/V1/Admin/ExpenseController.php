<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Admin\AdminResourceController;
use App\Http\Resources\Admin\GenericAdminResource;
use App\Models\Expense;
use App\Models\ExpenseAttachment;
use App\Services\ExpenseService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ExpenseController extends AdminResourceController
{
    public function __construct(private ExpenseService $expenses) {}

    protected function modelClass(): string
    {
        return Expense::class;
    }

    protected function resourceClass(): string
    {
        return GenericAdminResource::class;
    }

    protected function searchableColumns(): array
    {
        return ['expense_number', 'description', 'reference'];
    }

    public function index(Request $request): JsonResponse
    {
        $query = Expense::query()
            ->with('category:id,name,is_active')
            ->orderByDesc('id');

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function ($builder) use ($search): void {
                $builder
                    ->where('expense_number', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('reference', 'like', "%{$search}%");
            });
        }

        return ApiResponse::paginated(
            $query->paginate((int) $request->input('per_page', 25)),
            GenericAdminResource::class
        );
    }

    public function recordDirect(Request $request): JsonResponse
    {
        $data = $request->validate([
            'expense_category_id' => ['required', 'integer', 'exists:expense_categories,id'],
            'expense_date' => ['required', 'date'],
            'description' => ['required', 'string', 'max:2000'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'currency_code' => ['required', 'string', 'size:3', 'exists:currencies,code'],
            'exchange_rate_to_base' => ['nullable', 'numeric', 'gt:0'],
            'payment_method' => [
                'required',
                Rule::in(['cash', 'card', 'bank_transfer', 'other']),
            ],
            'reference' => ['nullable', 'string', 'max:255'],
        ]);

        $expense = $this->expenses->recordAndPost($data, $request->user());

        return ApiResponse::success(
            new GenericAdminResource($expense),
            'Expense recorded and posted.',
            201
        );
    }

    public function post(Request $request, Expense $expense): JsonResponse
    {
        $record = $this->expenses->post($expense, $request->user());

        return ApiResponse::success(
            new GenericAdminResource($record),
            'Expense posted.'
        );
    }

    public function void(Request $request, Expense $expense): JsonResponse
    {
        $record = $this->expenses->void($expense, $request->user());

        return ApiResponse::success(
            new GenericAdminResource($record),
            'Expense voided.'
        );
    }

    public function attach(Request $request, Expense $expense): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:5120'],
        ]);

        $file = $request->file('file');
        $path = $file->store("expenses/{$expense->id}", 'local');

        $attachment = ExpenseAttachment::query()->create([
            'expense_id' => $expense->id,
            'disk' => 'local',
            'path' => $path,
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getClientMimeType() ?? 'application/octet-stream',
            'size' => $file->getSize(),
        ]);

        return ApiResponse::success(new GenericAdminResource($attachment), 'Attachment stored.', 201);
    }
}
