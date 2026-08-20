using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

public sealed class ReportsPanel : UserControl, IAsyncLoadable
{
    private readonly DateTimePicker from = new() { Format = DateTimePickerFormat.Short, Value = DateTime.Today.AddMonths(-1) };
    private readonly DateTimePicker to = new() { Format = DateTimePickerFormat.Short, Value = DateTime.Today };
    private readonly ComboBox source = Ui.Combo(140);
    private readonly FlowLayoutPanel kpis = new()
    {
        Dock = DockStyle.Fill,
        WrapContents = true,
        AutoScroll = false,
        Padding = new Padding(16, 4, 8, 4),
        BackColor = Ui.Cream
    };
    private readonly DataGridView lowStockGrid = Ui.Grid();
    private readonly DataGridView movementsGrid = Ui.Grid();
    private readonly Label status = Ui.Hint("Choose a date range and load reports.");
    private readonly Panel kpiHost = new()
    {
        Dock = DockStyle.Top,
        Height = 280,
        Padding = new Padding(4, 0, 4, 4),
        BackColor = Ui.Cream
    };
    private List<LowStockItem> lowStock = [];
    private List<(string Label, string Value)> reportCards = [];

    public ReportsPanel()
    {
        Dock = DockStyle.Fill;
        BackColor = Ui.Cream;
        source.Items.AddRange(["all", "desktop", "website"]);
        source.SelectedIndex = 0;
        var toolbar = Ui.Toolbar();
        var load = Ui.Primary("Load reports");
        load.Click += async (_, _) => await LoadAsync();
        var export = Ui.Ghost("Export CSV");
        export.Click += (_, _) => Ui.ExportGrid(lowStockGrid.RowCount > 0 ? lowStockGrid : movementsGrid, "reports");
        var print = Ui.Ghost("Print");
        print.Click += (_, _) => PrintHelper.PrintReport($"{from.Value:dd MMM yyyy} to {to.Value:dd MMM yyyy}", reportCards);
        toolbar.Controls.AddRange([Ui.Hint("From"), from, Ui.Hint("To"), to, Ui.Hint("Source"), source, load, export, print]);

        kpis.Dock = DockStyle.Fill;
        kpis.WrapContents = true;
        kpis.AutoScroll = false;
        kpis.Padding = new Padding(12, 4, 8, 4);
        kpiHost.Controls.Add(kpis);
        Resize += (_, _) => LayoutKpis();
        HandleCreated += (_, _) => LayoutKpis();
        lowStockGrid.Dock = DockStyle.Fill;
        movementsGrid.Dock = DockStyle.Fill;
        lowStockGrid.CellDoubleClick += async (_, _) => await OpenLowStockAsync();
        var lowPage = new TabPage("Low stock") { BackColor = Ui.Cream, Padding = new Padding(8, 8, 8, 8) };
        lowPage.Controls.Add(lowStockGrid);
        var movePage = new TabPage("Stock movements") { BackColor = Ui.Cream, Padding = new Padding(8, 8, 8, 8) };
        movePage.Controls.Add(movementsGrid);
        var tabs = Ui.Tabs();
        tabs.TabPages.AddRange([lowPage, movePage]);

        Controls.Add(tabs);
        Controls.Add(kpiHost);
        Controls.Add(toolbar);
        Controls.Add(ExpensesPanel.ModuleHeader("Reports", status));
    }

    private void LayoutKpis()
    {
        int count = Math.Max(kpis.Controls.Count, 7);
        int columns = Math.Max(1, (kpiHost.ClientSize.Width > 0 ? kpiHost.ClientSize.Width : Width) / 240);
        int rows = (int)Math.Ceiling(count / (double)columns);
        kpiHost.Height = Math.Clamp(12 + (rows * 138), 148, 420);
    }

    public async Task LoadAsync()
    {
        await Ui.Run(this, async () =>
        {
            string query = $"date_from={from.Value:yyyy-MM-dd}&date_to={to.Value:yyyy-MM-dd}";
            if (source.SelectedItem is string selected && selected is not "all")
            {
                query += $"&source={selected}";
            }

            var sales = (await ApiClient.Instance.GetAsync<ApiEnvelope<ReportTotals>>($"admin/reports/sales?{query}")).Data;
            var purchases = (await ApiClient.Instance.GetAsync<ApiEnvelope<ReportTotals>>($"admin/reports/purchases?{query}")).Data;
            var expenses = (await ApiClient.Instance.GetAsync<ApiEnvelope<ReportTotals>>($"admin/reports/expenses?{query}")).Data;
            var gross = (await ApiClient.Instance.GetAsync<ApiEnvelope<ReportTotals>>($"admin/reports/gross-profit?{query}")).Data;
            var net = (await ApiClient.Instance.GetAsync<ApiEnvelope<ReportTotals>>($"admin/reports/net-profit?{query}")).Data;
            var valuation = (await ApiClient.Instance.GetAsync<ApiEnvelope<ReportTotals>>("admin/reports/inventory-valuation")).Data;
            var low = (await ApiClient.Instance.GetAsync<ApiEnvelope<ReportList<LowStockItem>>>("admin/reports/low-stock")).Data;
            var movements = (await ApiClient.Instance.GetAsync<ApiEnvelope<ReportList<StockMovementRow>>>($"admin/reports/stock-movements?{query}")).Data;

            reportCards =
            [
                ("Net sales", $"{Ui.Money(sales?.NetSales ?? 0)} · {sales?.OrderCount ?? 0} orders"),
                ("Purchases", $"{Ui.Money(purchases?.PurchaseTotal ?? 0)} · {purchases?.PurchaseCount ?? 0} POs"),
                ("Expenses", $"{Ui.Money(expenses?.ExpenseTotal ?? 0)} · {expenses?.ExpenseCount ?? 0} posted"),
                ("COGS", Ui.Money(gross?.Cogs ?? 0)),
                ("Gross profit", Ui.Money(gross?.GrossProfit ?? 0)),
                ("Net profit", Ui.Money(net?.NetProfit ?? 0)),
                ("Inventory", Ui.Money(valuation?.TotalValuation ?? 0))
            ];
            kpis.Controls.Clear();
            foreach ((string label, string value) in reportCards)
            {
                kpis.Controls.Add(Ui.Kpi(label, value));
            }

            lowStock = low?.Items ?? [];
            lowStockGrid.DataSource = lowStock.Select(item => new
            {
                item.Name,
                OnHand = Ui.Qty(item.Quantity),
                Min = Ui.Qty(item.MinimumStock)
            }).ToList();
            movementsGrid.DataSource = movements?.Movements.Select(item => new { item.TransactionNumber, item.Type, item.Status, item.TransactionDate }).ToList();
            status.Text = $"Updated {DateTime.Now:h:mm tt} · double-click a low-stock row to open the item";
            LayoutKpis();
        }, status);
    }

    private async Task OpenLowStockAsync()
    {
        string? name = lowStockGrid.CurrentRow?.Cells["Name"].Value?.ToString();
        LowStockItem? row = lowStock.FirstOrDefault(item => item.Name == name);
        if (row is null || string.IsNullOrWhiteSpace(row.PublicId))
        {
            return;
        }

        var envelope = await ApiClient.Instance.GetAsync<ApiEnvelope<InventoryItemRecord>>($"admin/inventory-items/{row.PublicId}");
        if (envelope.Data is null)
        {
            return;
        }

        using var dialog = new InventoryItemDialog(envelope.Data);
        dialog.ShowDialog(this);
        await LoadAsync();
    }
}
