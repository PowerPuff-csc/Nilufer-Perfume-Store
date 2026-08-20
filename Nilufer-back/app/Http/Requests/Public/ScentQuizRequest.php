<?php

namespace App\Http\Requests\Public;

use Illuminate\Foundation\Http\FormRequest;

class ScentQuizRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email' => ['nullable', 'email', 'max:255'],
            'answers' => ['required', 'array'],
            'answers.*' => ['nullable'],
            'website' => ['nullable', 'string', 'max:0'],
        ];
    }
}
