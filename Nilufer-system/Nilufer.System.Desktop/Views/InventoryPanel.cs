using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

public sealed class InventoryPanel : UserControl, IAsyncLoadable
{
    private readonly DataGridView grid = Ui.Grid();
    private readonly Label status = Ui.Hint("Loading inventory…");
    private readonly SearchBar search = Ui.Search();
    private readonly PageBar pager = new();
    private List<InventoryItemRecord> items = [];

    public InventoryPanel()
    {
        Dock = DockStyle.Fill;
        BackColor = Ui.Cream;
        var toolbar = Ui.Toolbar();
        search.PlaceholderText = "Search SKU or name";
        search.Submitted += async (_, _) => { pager.Reset(); await LoadAsync(); };
        search.ArmLiveSearch(async (_, _) => { pager.Reset(); await LoadAsync(); });
        var add = Ui.Primary("+ Item");
        add.Click += async (_, _) =>
        {
            using var dialog = new InventoryItemDialog();
            if (dialog.ShowDialog(this) == DialogResult.OK) await LoadAsync();
        };
        var edit = Ui.Ghost("Edit item");
        edit.Click += async (_, _) =>
        {
            InventoryItemRecord? selected = Selected();
            if (selected is null) return;
            using var dialog = new InventoryItemDialog(selected);
            if (dialog.ShowDialog(this) == DialogResult.OK) await LoadAsync();
        };
        var stockIn = Ui.Ghost("Stock in");
        stockIn.Click += async (_, _) => await AdjustAsync("stock-in");
        var stockOut = Ui.Ghost("Stock out");
        stockOut.Click += async (_, _) => await AdjustAsync("stock-out");
        var transfer = Ui.Ghost("Transfer");
        transfer.Click += async (_, _) => await TransferAsync();
        var ledger = Ui.Ghost("Ledger");
        ledger.Click += async (_, _) => await ShowLedgerAsync();
        var export = Ui.Ghost("Export CSV");
        export.Click += (_, _) => Ui.ExportGrid(grid, "inventory");
        pager.Changed += async () => await LoadAsync();
        toolbar.Controls.AddRange([add, edit, stockIn, stockOut, transfer, ledger, pager, export]);
        Controls.Add(Ui.TableHost(grid));
        Controls.Add(toolbar);
        Controls.Add(Ui.SearchBand(search));
        Controls.Add(ExpensesPanel.ModuleHeader("Inventory", status));
    }

    public async Task LoadAsync()
    {
        await Ui.Run(this, async () =>
        {
            string query = $"admin/inventory-items?per_page=50&page={pager.Page}";
            if (!string.IsNullOrWhiteSpace(search.Query))
            {
                query += $"&search={Uri.EscapeDataString(search.Query)}";
            }

            var payload = await ApiClient.Instance.GetAsync<ApiList<InventoryItemRecord>>(query);
            items = payload.Data;
            pager.Bind(payload.Meta);
            grid.DataSource = items.Select(item => new
            {
                item.Sku,
                item.Name,
                item.Type,
                OnHand = item.OnHandQuantity,
                Min = item.MinimumStock,
                Warehouses = string.Join(" · ", item.StockBalances.Select(balance => $"{balance.Warehouse?.Code ?? "?"}:{balance.Quantity:N2}")),
                Status = item.IsActive ? "Active" : "Inactive"
            }).ToList();
            status.Text = $"{payload.Meta?.Total ?? items.Count} item(s) · page {pager.Page}/{pager.LastPage}";
        }, status);
    }

    private InventoryItemRecord? Selected()
    {
        string? sku = grid.CurrentRow?.Cells["Sku"].Value?.ToString();
        return items.FirstOrDefault(item => item.Sku == sku);
    }

    private async Task AdjustAsync(string action)
    {
        InventoryItemRecord? item = Selected();
        if (item is null) return;
        if (action == "stock-out" && !Ui.Confirm($"Post a stock-out for {item.Name}?"))
        {
            return;
        }

        using var form = new StockAdjustForm(item, action);
        if (form.ShowDialog(this) == DialogResult.OK) await LoadAsync();
    }

    private async Task TransferAsync()
    {
        InventoryItemRecord? item = Selected();
        if (item is null) return;
        using var form = new StockAdjustForm(item, "transfer");
        if (form.ShowDialog(this) == DialogResult.OK) await LoadAsync();
    }

    private async Task ShowLedgerAsync()
    {
        var payload = await ApiClient.Instance.GetAsync<ApiList<Dictionary<string, object>>>("admin/stock-transactions?per_page=50");
        using var form = new Form { Text = "Stock ledger", Size = new Size(900, 500), StartPosition = FormStartPosition.CenterParent };
        var ledger = Ui.Grid();
        ledger.DataSource = payload.Data;
        form.Controls.Add(ledger);
        var export = Ui.Ghost("Export CSV");
        export.Dock = DockStyle.Top;
        export.Click += (_, _) => Ui.ExportGrid(ledger, "stock-ledger");
        form.Controls.Add(export);
        form.ShowDialog(this);
    }
}

internal sealed class InventoryItemDialog : Form
{
    private readonly InventoryItemRecord? existing;
    private readonly TextBox sku = Ui.Field(280);
    private readonly TextBox name = Ui.Field(280);
    private readonly ComboBox type = Ui.Combo(200);
    private readonly ComboBox unit = Ui.Combo(200);
    private readonly NumericUpDown min = Ui.Number(1000000, 2);
    private readonly CheckBox active = new() { Text = "Active", Checked = true, AutoSize = true };

    public InventoryItemDialog(InventoryItemRecord? existing = null)
    {
        this.existing = existing;
        Text = existing is null ? "New inventory item" : $"Edit {existing.Sku}";
        Size = new Size(380, 460);
        StartPosition = FormStartPosition.CenterParent;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        BackColor = Ui.Cream;
        type.Items.AddRange(["finished_perfume", "ingredient", "bottle", "packaging"]);
        type.SelectedItem = existing?.Type ?? "finished_perfume";
        sku.Text = existing?.Sku ?? string.Empty;
        name.Text = existing?.Name ?? string.Empty;
        min.Value = existing?.MinimumStock ?? 0;
        active.Checked = existing?.IsActive ?? true;
        var save = Ui.Primary("Save");
        save.Click += async (_, _) => await SaveAsync();
        var layout = new FlowLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(24), FlowDirection = FlowDirection.TopDown };
        layout.Controls.AddRange([Ui.Hint("SKU"), sku, Ui.Hint("Name"), name, Ui.Hint("Type"), type, Ui.Hint("Unit"), unit, Ui.Hint("Minimum stock"), min, active, save]);
        Controls.Add(layout);
        Shown += async (_, _) =>
        {
            var units = (await ApiClient.Instance.GetAsync<ApiEnvelope<List<UnitOption>>>("admin/units")).Data ?? [];
            unit.DataSource = units;
            if (existing is not null)
            {
                unit.SelectedItem = units.FirstOrDefault(item => item.Id == existing.UnitId) ?? existing.Unit;
            }
        };
    }

    private async Task SaveAsync()
    {
        if (unit.SelectedItem is not UnitOption selectedUnit) return;
        await Ui.Run(this, async () =>
        {
            var body = new
            {
                sku = sku.Text.Trim(),
                name = name.Text.Trim(),
                type = type.SelectedItem?.ToString(),
                unit_id = selectedUnit.Id,
                minimum_stock = min.Value,
                is_active = active.Checked
            };

            if (existing is null)
            {
                await ApiClient.Instance.PostAsync("admin/inventory-items", body);
            }
            else
            {
                await ApiClient.Instance.PutAsync<object>($"admin/inventory-items/{existing.Id}", body);
            }

            DialogResult = DialogResult.OK;
        });
    }
}

internal sealed class StockAdjustForm : Form
{
    private readonly InventoryItemRecord item;
    private readonly string action;
    private readonly ComboBox fromWarehouse = Ui.Combo(240);
    private readonly ComboBox toWarehouse = Ui.Combo(240);
    private readonly NumericUpDown quantity = Ui.Number();
    private readonly NumericUpDown cost = Ui.Number();
    private readonly TextBox reason = Ui.Field(280);

    public StockAdjustForm(InventoryItemRecord item, string action)
    {
        this.item = item;
        this.action = action;
        Text = action.Replace("-", " ");
        Size = new Size(360, 420);
        StartPosition = FormStartPosition.CenterParent;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        BackColor = Ui.Cream;
        var save = Ui.Primary("Post");
        save.Click += async (_, _) => await SaveAsync();
        var layout = new FlowLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(24), FlowDirection = FlowDirection.TopDown };
        layout.Controls.AddRange([Ui.Hint("Warehouse"), fromWarehouse]);
        if (action == "transfer")
        {
            layout.Controls.AddRange([Ui.Hint("To warehouse"), toWarehouse]);
        }
        layout.Controls.AddRange([Ui.Hint("Quantity"), quantity, Ui.Hint("Unit cost"), cost, Ui.Hint("Reason"), reason, save]);
        Controls.Add(layout);
        Shown += async (_, _) =>
        {
            var warehouses = (await ApiClient.Instance.GetAsync<ApiList<WarehouseOption>>("admin/warehouses?per_page=100")).Data;
            fromWarehouse.DataSource = warehouses.ToList();
            toWarehouse.DataSource = warehouses.ToList();
        };
    }

    private async Task SaveAsync()
    {
        if (fromWarehouse.SelectedItem is not WarehouseOption warehouse) return;
        await Ui.Run(this, async () =>
        {
            if (action == "transfer" && toWarehouse.SelectedItem is WarehouseOption destination)
            {
                await ApiClient.Instance.PostAsync("admin/stock-transactions/transfer", new
                {
                    inventory_item_id = item.Id,
                    from_warehouse_id = warehouse.Id,
                    to_warehouse_id = destination.Id,
                    quantity = quantity.Value,
                    reason = reason.Text
                });
            }
            else
            {
                await ApiClient.Instance.PostAsync($"admin/stock-transactions/{action}", new
                {
                    inventory_item_id = item.Id,
                    warehouse_id = warehouse.Id,
                    quantity = quantity.Value,
                    unit_cost = cost.Value,
                    reason = reason.Text
                });
            }

            DialogResult = DialogResult.OK;
        });
    }
}
