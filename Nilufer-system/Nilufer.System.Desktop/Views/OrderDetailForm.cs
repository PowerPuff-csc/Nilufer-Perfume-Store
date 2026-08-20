using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

public sealed class OrderDetailForm : Form
{
    private readonly string orderId;
    private readonly Label heading = Ui.Heading("Order");
    private readonly Label customer = Ui.Hint("");
    private readonly Label address = Ui.Hint("");
    private readonly Label notes = Ui.Hint("");
    private readonly DataGridView items = Ui.Grid();
    private readonly DataGridView payments = Ui.Grid();
    private readonly DataGridView timeline = Ui.Grid();
    private OrderRecord? order;

    public OrderDetailForm(string orderId)
    {
        this.orderId = orderId;
        Text = "Order";
        Ui.StyleDialog(this, 980, 760);
        heading.UseMnemonic = false;

        var toolbar = Ui.Toolbar();
        toolbar.Controls.AddRange([
            ActionButton("Confirm", "confirmed"),
            ActionButton("Process", "processing"),
            ActionButton("Ship", "shipped"),
            ActionButton("Deliver", "delivered"),
            ActionButton("Complete", "completed"),
            ActionButton("Cancel", "cancelled", true)
        ]);
        var fulfill = Ui.Primary("Fulfill stock", 150, 36);
        fulfill.Click += async (_, _) => await FulfillAsync();
        var pay = Ui.Ghost("Record payment");
        pay.Click += async (_, _) => await PayAsync();
        var collect = Ui.Ghost("COD collected");
        collect.Click += async (_, _) => await CollectCodAsync();
        var refund = Ui.Ghost("Refund");
        refund.Click += async (_, _) => await RefundAsync();
        var print = Ui.Ghost("Receipt");
        print.Click += (_, _) =>
        {
            if (order is not null)
            {
                PrintHelper.PrintReceipt(order);
            }
        };
        var invoice = Ui.Ghost("Invoice");
        invoice.Click += async (_, _) => await OpenInvoiceAsync();
        toolbar.Controls.AddRange([fulfill, pay, collect, refund, print, invoice]);

        var intro = new Panel
        {
            Dock = DockStyle.Top,
            AutoSize = true,
            Padding = new Padding(24, 12, 24, 8)
        };
        var eyebrow = Ui.Eyebrow("Atelier order");
        eyebrow.Dock = DockStyle.Top;
        heading.Dock = DockStyle.Top;
        customer.Dock = DockStyle.Top;
        address.Dock = DockStyle.Top;
        notes.Dock = DockStyle.Top;
        intro.Controls.Add(notes);
        intro.Controls.Add(address);
        intro.Controls.Add(customer);
        intro.Controls.Add(heading);
        intro.Controls.Add(eyebrow);

        var tabs = Ui.Tabs();
        tabs.TabPages.Add(Page("Items", items));
        tabs.TabPages.Add(Page("Payments", payments));
        tabs.TabPages.Add(Page("Timeline", timeline));

        Controls.Add(tabs);
        Controls.Add(intro);
        Controls.Add(toolbar);
        Shown += async (_, _) => await ReloadAsync();
    }

    private static TabPage Page(string title, DataGridView grid)
    {
        var page = new TabPage(title) { BackColor = Ui.Cream, Padding = new Padding(8) };
        page.Controls.Add(grid);
        return page;
    }

    private Button ActionButton(string label, string status, bool confirm = false)
    {
        var button = Ui.Ghost(label, 96);
        button.Click += async (_, _) =>
        {
            if (confirm && !Ui.Confirm($"Mark this order as {status}?"))
            {
                return;
            }

            await Ui.Run(this, async () =>
            {
                await ApiClient.Instance.PostAsync($"admin/orders/{orderId}/status", new { status });
                await ReloadAsync();
                Ui.Notice(this, $"Marked {status}");
            });
        };
        return button;
    }

    private async Task ReloadAsync()
    {
        var envelope = await ApiClient.Instance.GetAsync<ApiEnvelope<OrderRecord>>($"admin/orders/{orderId}");
        order = envelope.Data;
        if (order is null)
        {
            return;
        }

        Text = order.OrderNumber;
        heading.Text = order.OrderNumber;
        customer.Text = $"{order.CustomerName}  ·  {order.CustomerPhone}  ·  {order.CustomerEmail}  ·  {Ui.Humanize(order.Source)}  ·  {Ui.Money(order.GrandTotal, order.CurrencyCode)}";
        address.Text = order.Addresses.Count == 0
            ? "No shipping address on file."
            : string.Join("  ·  ", order.Addresses.Select(item => $"{Ui.Humanize(item.Type)}: {item.Line}"));
        notes.Text = string.IsNullOrWhiteSpace(order.CustomerNotes) ? "No customer notes." : order.CustomerNotes;
        items.DataSource = order.Items.Select(item => new
        {
            Item = item.ProductName,
            Qty = item.Quantity,
            Price = Ui.Money(item.UnitPrice, order.CurrencyCode)
        }).ToList();
        payments.DataSource = order.Payments.Select(item => new
        {
            Method = item.Method,
            Amount = Ui.Money(item.Amount, order.CurrencyCode),
            item.Status
        }).ToList();
        timeline.DataSource = order.StatusHistories.Select(item => new
        {
            From = item.OldStatus,
            To = item.NewStatus,
            item.Note
        }).ToList();
    }

    private async Task FulfillAsync()
    {
        using var picker = new WarehousePicker("Fulfill from warehouse");
        if (picker.ShowDialog(this) != DialogResult.OK)
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PostAsync($"admin/orders/{orderId}/fulfill", new { warehouse_id = picker.WarehouseId });
            await ReloadAsync();
            Ui.Notice(this, "Stock fulfilled");
        });
    }

    private async Task PayAsync()
    {
        if (order is null)
        {
            return;
        }

        using var dialog = new PaymentDialog(order.GrandTotal, order.CurrencyCode);
        if (dialog.ShowDialog(this) != DialogResult.OK)
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PostAsync($"admin/orders/{orderId}/payments", dialog.Payload);
            await ReloadAsync();
            Ui.Notice(this, "Payment recorded");
        });
    }

    private async Task CollectCodAsync()
    {
        if (order is null)
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PostAsync($"admin/orders/{orderId}/payments", new
            {
                amount = order.GrandTotal,
                method = "cash_on_delivery",
                currency_code = order.CurrencyCode,
                reference = "COD collected"
            });
            await ReloadAsync();
            Ui.Notice(this, "COD collected");
        });
    }

    private async Task OpenInvoiceAsync()
    {
        await Ui.Run(this, async () =>
        {
            string html = await ApiClient.Instance.GetTextAsync($"admin/orders/{orderId}/invoice");
            PrintHelper.OpenHtml($"{order?.OrderNumber}-invoice", html);
        });
    }

    private async Task RefundAsync()
    {
        if (order is null || order.Items.Count == 0)
        {
            return;
        }

        if (!Ui.Confirm("Refund this order and return stock to a warehouse?"))
        {
            return;
        }

        using var picker = new WarehousePicker("Return stock to warehouse");
        if (picker.ShowDialog(this) != DialogResult.OK)
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PostAsync($"admin/orders/{orderId}/refunds", new
            {
                reason = "Customer return",
                warehouse_id = picker.WarehouseId,
                items = order.Items.Select(item => new { order_item_id = item.Id, quantity = item.Quantity }).ToList()
            });
            await ReloadAsync();
            Ui.Notice(this, "Refund posted");
        });
    }
}
