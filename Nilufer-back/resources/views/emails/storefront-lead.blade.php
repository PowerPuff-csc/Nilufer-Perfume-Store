<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>{{ $heading }}</title>
</head>
<body style="font-family: Georgia, serif; color: #211916; line-height: 1.5;">
    <h1 style="font-weight: 400;">{{ $heading }}</h1>
    <table cellpadding="6" cellspacing="0">
        @foreach ($fields as $label => $value)
            <tr>
                <td style="padding-right: 16px; text-transform: uppercase; letter-spacing: 0.12em; font-size: 11px; color: #8c3446;">
                    {{ $label }}
                </td>
                <td>
                    {{ is_array($value) ? implode(', ', $value) : ($value ?: '—') }}
                </td>
            </tr>
        @endforeach
    </table>
</body>
</html>
