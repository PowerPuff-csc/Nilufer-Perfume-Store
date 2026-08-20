using System.Diagnostics;
using System.Net;
using Nilufer.System.Desktop.Models;

namespace Nilufer.System.Desktop.Infrastructure;

internal static class PrintHelper
{
    public static void OpenHtml(string title, string html)
    {
        string file = Path.Combine(Path.GetTempPath(), $"{Safe(title)}-{DateTime.Now:HHmmss}.html");
        File.WriteAllText(file, html);
        Process.Start(new ProcessStartInfo(file) { UseShellExecute = true });
    }

    public static void PrintText(string title, string body) =>
        OpenHtml(title, Wrap(title, $"<pre>{WebUtility.HtmlEncode(body)}</pre>"));

    public static void PrintReceipt(OrderRecord order)
    {
        var rows = string.Join("", order.Items.Select(item =>
            $"<tr><td>{WebUtility.HtmlEncode(item.ProductName)}</td><td>{item.Quantity:N2}</td><td>{WebUtility.HtmlEncode(Ui.Money(item.UnitPrice, order.CurrencyCode))}</td></tr>"));
        string body =
            $"<p class=\"meta\">{WebUtility.HtmlEncode(Ui.Humanize(order.Source))} · {WebUtility.HtmlEncode(Ui.When(order.PlacedAt))}</p>" +
            $"<p>{WebUtility.HtmlEncode(order.CustomerName)}<br>{WebUtility.HtmlEncode(order.CustomerPhone)}<br>{WebUtility.HtmlEncode(order.CustomerEmail ?? "")}</p>" +
            $"<table><thead><tr><th>Item</th><th>Qty</th><th>Price</th></tr></thead><tbody>{rows}</tbody></table>" +
            $"<p class=\"total\">{WebUtility.HtmlEncode(Ui.Money(order.GrandTotal, order.CurrencyCode))}</p>" +
            $"<p class=\"meta\">Payment {WebUtility.HtmlEncode(Ui.Humanize(order.PaymentStatus))} · {WebUtility.HtmlEncode(Ui.Humanize(order.PaymentMethod))}</p>";
        OpenHtml($"{order.OrderNumber} receipt", Wrap($"Receipt {order.OrderNumber}", body));
    }

    public static void PrintReport(string range, IEnumerable<(string Label, string Value)> cards)
    {
        string items = string.Join("", cards.Select(card =>
            $"<article><small>{WebUtility.HtmlEncode(card.Label)}</small><strong>{WebUtility.HtmlEncode(card.Value)}</strong></article>"));
        OpenHtml("NİLÜFER reports", Wrap($"Reports · {range}", $"<div class=\"kpis\">{items}</div>"));
    }

    private static string Wrap(string title, string body)
    {
        string heading = WebUtility.HtmlEncode(title);
        return $@"<!DOCTYPE html>
<html>
<head>
  <meta charset=""utf-8"">
  <title>{heading}</title>
  <link rel=""stylesheet"" href=""https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Manrope:wght@400;600&display=swap"">
  <style>
    body {{ margin: 48px auto; max-width: 720px; background: #f8f5ef; color: #211916; font-family: Manrope, sans-serif; }}
    .eyebrow {{ letter-spacing: .22em; text-transform: uppercase; font-size: 11px; color: #8c3446; }}
    h1 {{ font-family: 'Cormorant Garamond', serif; font-weight: 500; font-size: 42px; margin: 8px 0 24px; }}
    .rule {{ width: 88px; height: 1px; background: #a98655; margin: 0 0 24px; }}
    table {{ width: 100%; border-collapse: collapse; }}
    th, td {{ text-align: left; padding: 10px 0; border-bottom: 1px solid #e8d8c8; font-size: 14px; }}
    .total {{ font-family: 'Cormorant Garamond', serif; font-size: 28px; }}
    .meta {{ color: #59443d; font-size: 13px; }}
    .kpis {{ display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }}
    article {{ background: #fcf9f4; padding: 18px; border: 1px solid #e8d8c8; }}
    article small {{ display: block; letter-spacing: .16em; text-transform: uppercase; font-size: 10px; color: #8c3446; }}
    article strong {{ font-family: 'Cormorant Garamond', serif; font-size: 28px; font-weight: 500; }}
    pre {{ white-space: pre-wrap; font: 14px Manrope, sans-serif; }}
    .print {{ margin-top: 28px; background: #211916; color: #f8f5ef; border: 0; padding: 12px 18px; letter-spacing: .16em; text-transform: uppercase; font-size: 10px; }}
    @media print {{ .print {{ display: none; }} }}
  </style>
</head>
<body>
  <p class=""eyebrow"">NİLÜFER · Beirut atelier</p>
  <h1>{heading}</h1>
  <div class=""rule""></div>
  {body}
  <p><button class=""print"" onclick=""window.print()"">Print / save as PDF</button></p>
</body>
</html>";
    }

    private static string Safe(string title) =>
        string.Concat(title.Where(character => char.IsLetterOrDigit(character) || character is '-' or '_'));
}
