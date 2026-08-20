<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Invoice {{ $order->order_number }}</title>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Manrope:wght@400;600&display=swap">
    <style>
        body { font-family: Manrope, sans-serif; color: #211916; margin: 48px auto; max-width: 720px; background: #f8f5ef; }
        .eyebrow { letter-spacing: 0.22em; text-transform: uppercase; font-size: 11px; color: #8c3446; }
        h1 { font-family: 'Cormorant Garamond', serif; font-weight: 500; font-size: 42px; margin: 8px 0 18px; }
        .rule { width: 88px; height: 1px; background: #a98655; margin: 0 0 24px; }
        table { width: 100%; border-collapse: collapse; margin-top: 24px; }
        th, td { text-align: left; padding: 10px 0; border-bottom: 1px solid #e8d8c8; }
        .total { font-family: 'Cormorant Garamond', serif; font-size: 28px; }
        .print { margin-top: 28px; background: #211916; color: #f8f5ef; border: 0; padding: 12px 18px; letter-spacing: .16em; text-transform: uppercase; font-size: 10px; }
        @media print { .no-print { display: none; } }
    </style>
</head>
<body>
    <p class="eyebrow">NİLÜFER · Beirut atelier</p>
    <h1>Invoice</h1>
    <div class="rule"></div>
    <p>{{ $order->order_number }} · {{ optional($order->placed_at)->format('d M Y') }}</p>
    <p>{{ $order->customer_name }}<br>{{ $order->customer_email }}<br>{{ $order->customer_phone }}</p>
    @php($shipping = $order->addresses->firstWhere('type', 'shipping'))
    @if ($shipping)
        <p>{{ $shipping->street }} {{ $shipping->building }}<br>{{ $shipping->area }}, {{ $shipping->city }}<br>{{ $shipping->governorate }}, {{ $shipping->country }}</p>
    @endif
    <table>
        <thead>
            <tr><th>Item</th><th>Qty</th><th>Total</th></tr>
        </thead>
        <tbody>
            @foreach ($order->items as $item)
                <tr>
                    <td>{{ $item->product_name_snapshot }} · {{ $item->variant_name_snapshot }}</td>
                    <td>{{ (float) $item->quantity }}</td>
                    <td>{{ number_format((float) $item->line_total, 2) }} {{ $order->currency_code }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>
    <p>Shipping {{ number_format((float) $order->shipping_total, 2) }} {{ $order->currency_code }}</p>
    @if ((float) $order->discount_total > 0)
        <p>Discount −{{ number_format((float) $order->discount_total, 2) }} {{ $order->currency_code }}</p>
    @endif
    <p class="total">Total {{ number_format((float) $order->grand_total, 2) }} {{ $order->currency_code }}</p>
    <p>Payment · {{ str_replace('_', ' ', $order->payment_method) }} · {{ $order->payment_status->value }}</p>
    <p class="no-print"><button class="print" onclick="window.print()">Print / save as PDF</button></p>
</body>
</html>
