<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GenericAdminResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $data = parent::toArray($request);

        if (isset($data['public_id'])) {
            $data['id'] = $data['public_id'];
        }

        return $data;
    }
}
