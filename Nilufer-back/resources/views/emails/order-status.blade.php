<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>{{ $heading }}</title>
</head>
<body style="font-family: Georgia, serif; color: #211916; line-height: 1.6;">
    <p style="letter-spacing: 0.18em; text-transform: uppercase; font-size: 11px; color: #8c3446;">NİLÜFER · Beirut</p>
    <h1 style="font-weight: 400;">{{ $heading }}</h1>
    <p>{{ $intro }}</p>
    <p>Order <strong>{{ $order->order_number }}</strong><br>
        Total {{ number_format((float) $order->grand_total, 2) }} {{ $order->currency_code }}</p>
    <p>Track your order on the NİLÜFER website with this number and the email or phone used at checkout.</p>
</body>
</html>
