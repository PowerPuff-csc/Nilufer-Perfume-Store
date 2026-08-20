<?php

namespace App\Http\Controllers\Api\V1\Account;

use App\Http\Controllers\Controller;
use App\Http\Requests\Account\StoreAddressRequest;
use App\Http\Requests\Account\UpdateAddressRequest;
use App\Http\Resources\CustomerAddressResource;
use App\Models\CustomerAddress;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AddressController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $addresses = $request->user()->customerAddresses()->orderByDesc('is_default')->get();

        return ApiResponse::success(CustomerAddressResource::collection($addresses));
    }

    public function store(StoreAddressRequest $request): JsonResponse
    {
        if ($request->boolean('is_default')) {
            $request->user()->customerAddresses()->update(['is_default' => false]);
        }

        $address = $request->user()->customerAddresses()->create($request->validated());

        return ApiResponse::success(new CustomerAddressResource($address), 'Address created.', 201);
    }

    public function show(Request $request, CustomerAddress $address): JsonResponse
    {
        $this->authorizeAddress($request, $address);

        return ApiResponse::success(new CustomerAddressResource($address));
    }

    public function update(UpdateAddressRequest $request, CustomerAddress $address): JsonResponse
    {
        $this->authorizeAddress($request, $address);

        if ($request->boolean('is_default')) {
            $request->user()->customerAddresses()->where('id', '!=', $address->id)->update(['is_default' => false]);
        }

        $address->update($request->validated());

        return ApiResponse::success(new CustomerAddressResource($address->fresh()));
    }

    public function destroy(Request $request, CustomerAddress $address): JsonResponse
    {
        $this->authorizeAddress($request, $address);
        $address->delete();

        return ApiResponse::message('Address deleted.');
    }

    private function authorizeAddress(Request $request, CustomerAddress $address): void
    {
        abort_if($address->user_id !== $request->user()->id, 404);
    }
}
