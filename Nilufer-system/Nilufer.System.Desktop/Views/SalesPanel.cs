using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

public sealed class SalesPanel : UserControl, IAsyncLoadable
{
    private readonly DataGridView grid = Ui.Grid();
    private readonly Label status = Ui.Hint("Loading orders…");
    private readonly ComboBox sourceFilter = Ui.Combo(140);
    private readonly ComboBox statusFilter = Ui.Combo(140);
    private readonly ComboBox paymentFilter = Ui.Combo(150);
    private readonly SearchBar search = Ui.Search();
    private readonly PageBar pager = new();
    private List<OrderRecord> orders = [];

    public SalesPanel()
    {
        Dock = DockStyle.Fill;
        BackColor = Ui.Cream;
        var header = Header();
        var sale = Ui.Primary("+ Direct sale");
        sale.Click += async (_, _) =>
        {
            using var form = new DirectSaleForm();
            if (form.ShowDialog(this) == DialogResult.OK)
            {
                await LoadAsync();
            }
        };
        var open = Ui.Ghost("Open order");
        open.Click += async (_, _) => await OpenSelectedAsync();
        var export = Ui.Ghost("Export CSV");
        export.Click += (_, _) => Ui.ExportGrid(grid, "orders");
        sourceFilter.Items.AddRange(["all", "desktop", "website"]);
        sourceFilter.SelectedIndex = 0;
        statusFilter.Items.AddRange(["all", "pending", "confirmed", "processing", "shipped", "delivered", "completed", "cancelled"]);
        statusFilter.SelectedIndex = 0;
        paymentFilter.Items.AddRange(["all", "unpaid COD", "unpaid", "paid"]);
        paymentFilter.SelectedIndex = 0;
        search.PlaceholderText = "Search order number or customer";
        search.Submitted += async (_, _) => { pager.Reset(); await LoadAsync(); };
        search.ArmLiveSearch(async (_, _) => { pager.Reset(); await LoadAsync(); });
        sourceFilter.SelectedIndexChanged += async (_, _) => { pager.Reset(); await LoadAsync(); };
        statusFilter.SelectedIndexChanged += async (_, _) => { pager.Reset(); await LoadAsync(); };
        paymentFilter.SelectedIndexChanged += async (_, _) => { pager.Reset(); await LoadAsync(); };
        pager.Changed += async () => await LoadAsync();
        grid.CellDoubleClick += async (_, _) => await OpenSelectedAsync();

        var tableHost = Ui.TableHost(grid);
        var toolbar = Ui.Toolbar();
        toolbar.Controls.AddRange([
            sale, open, export,
            new Label { Text = "Source", AutoSize = true, Padding = new Padding(12, 8, 8, 0) }, sourceFilter,
            new Label { Text = "Status", AutoSize = true, Padding = new Padding(12, 8, 8, 0) }, statusFilter,
            new Label { Text = "Pay", AutoSize = true, Padding = new Padding(12, 8, 8, 0) }, paymentFilter,
            pager
        ]);

        Controls.Add(tableHost);
        Controls.Add(toolbar);
        Controls.Add(Ui.SearchBand(search));
        Controls.Add(header);
    }

    private Control Header()
    {
        var panel = new Panel
        {
            Dock = DockStyle.Top,
            AutoSize = true,
            AutoSizeMode = AutoSizeMode.GrowAndShrink,
            BackColor = Ui.Paper,
            Padding = new Padding(24, 14, 24, 12)
        };
        var title = Ui.Heading("Sales and orders");
        title.Dock = DockStyle.Top;
        status.Dock = DockStyle.Top;
        status.Padding = new Padding(2, 4, 0, 0);
        panel.Controls.Add(status);
        panel.Controls.Add(title);
        return panel;
    }

    public async Task LoadAsync()
    {
        await Ui.Run(this, async () =>
        {
            var query = new List<string> { $"per_page=50", $"page={pager.Page}" };
            if (sourceFilter.SelectedItem is string source && source is not "all")
            {
                query.Add($"source={source}");
            }

            if (statusFilter.SelectedItem is string orderStatus && orderStatus is not "all")
            {
                query.Add($"status={orderStatus}");
            }

            if (paymentFilter.SelectedItem is string pay && pay is not "all")
            {
                if (pay == "unpaid COD")
                {
                    query.Add("unpaid_cod=1");
                }
                else if (pay == "unpaid")
                {
                    query.Add("payment_status=pending");
                }
                else if (pay == "paid")
                {
                    query.Add("payment_status=paid");
                }
            }

            if (!string.IsNullOrWhiteSpace(search.Query))
            {
                query.Add($"search={Uri.EscapeDataString(search.Query)}");
            }

            var payload = await ApiClient.Instance.GetAsync<ApiList<OrderRecord>>($"admin/orders?{string.Join("&", query)}");
            orders = payload.Data;
            pager.Bind(payload.Meta);
            grid.DataSource = orders.Select(order => new
            {
                order.OrderNumber,
                order.Source,
                order.CustomerName,
                order.Status,
                Method = order.PaymentMethod,
                Payment = order.PaymentStatus,
                Fulfillment = order.FulfillmentStatus,
                Total = Ui.Money(order.GrandTotal, order.CurrencyCode),
                Date = order.PlacedAt
            }).ToList();
            search.ResultHint = $"{payload.Meta?.Total ?? orders.Count} orders";
            status.Text = $"{payload.Meta?.Total ?? orders.Count} order(s) · website and counter sales · Updated {DateTime.Now:h:mm tt}";
        }, status);
    }

    private async Task OpenSelectedAsync()
    {
        if (grid.CurrentRow is null)
        {
            return;
        }

        string? number = grid.CurrentRow.Cells["OrderNumber"].Value?.ToString();
        OrderRecord? order = orders.FirstOrDefault(item => item.OrderNumber == number);
        if (order is null)
        {
            return;
        }

        using var detail = new OrderDetailForm(order.Id);
        detail.ShowDialog(this);
        await LoadAsync();
    }
}
