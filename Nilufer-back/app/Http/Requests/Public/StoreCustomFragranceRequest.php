<?php

namespace App\Http\Requests\Public;

use Illuminate\Foundation\Http\FormRequest;

class StoreCustomFragranceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'recipient' => ['nullable', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:255'],
            'moods' => ['nullable', 'array'],
            'moods.*' => ['nullable', 'string', 'max:80'],
            'families' => ['nullable', 'array'],
            'families.*' => ['nullable', 'string', 'max:80'],
            'topNotes' => ['nullable', 'array'],
            'topNotes.*' => ['nullable', 'string', 'max:80'],
            'heartNotes' => ['nullable', 'array'],
            'heartNotes.*' => ['nullable', 'string', 'max:80'],
            'baseNotes' => ['nullable', 'array'],
            'baseNotes.*' => ['nullable', 'string', 'max:80'],
            'intensity' => ['nullable', 'string', 'max:40'],
            'occasions' => ['nullable', 'array'],
            'occasions.*' => ['nullable', 'string', 'max:80'],
            'memory' => ['nullable', 'string', 'max:2000'],
            'bottleOptions' => ['nullable', 'array'],
            'bottleOptions.liquidTone' => ['nullable', 'string', 'max:40'],
            'bottleOptions.labelTone' => ['nullable', 'string', 'max:40'],
            'bottleOptions.accentTone' => ['nullable', 'string', 'max:40'],
            'website' => ['nullable', 'string', 'max:0'],
        ];
    }
}
