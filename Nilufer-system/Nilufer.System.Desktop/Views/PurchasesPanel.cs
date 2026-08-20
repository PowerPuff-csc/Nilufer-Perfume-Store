using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

public sealed class PurchasesPanel : UserControl, IAsyncLoadable
{
    private readonly DataGridView grid = Ui.Grid();
    private readonly Label status = Ui.Hint("Loading purchase orders…");
    private readonly SearchBar search = Ui.Search();
    private readonly PageBar pager = new();
    private List<PurchaseOrderRecord> orders = [];

    public PurchasesPanel()
    {
        Dock = DockStyle.Fill;
        BackColor = Ui.Cream;
        var toolbar = Ui.Toolbar();
        var add = Ui.Primary("+ Purchase order");
        add.Click += async (_, _) => { using var form = new PurchaseOrderDialog(); if (form.ShowDialog(this) == DialogResult.OK) await LoadAsync(); };
        var approve = Ui.Ghost("Approve");
        approve.Click += async (_, _) => await PostSelected("approve");
        var receive = Ui.Ghost("Receive");
        receive.Click += async (_, _) => await ReceiveAsync();
        var pay = Ui.Ghost("Record payment");
        pay.Click += async (_, _) => await PayAsync();
        var cancel = Ui.Ghost("Cancel");
        cancel.Click += async (_, _) =>
        {
            if (Ui.Confirm("Cancel this purchase order?"))
            {
                await PostSelected("cancel");
            }
        };
        var suppliers = Ui.Ghost("Suppliers");
        suppliers.Click += async (_, _) => { using var form = new SupplierDialog(); form.ShowDialog(this); };
        var export = Ui.Ghost("Export CSV");
        export.Click += (_, _) => Ui.ExportGrid(grid, "purchases");
        search.PlaceholderText = "Search purchase order number";
        search.Submitted += async (_, _) => { pager.Reset(); await LoadAsync(); };
        search.ArmLiveSearch(async (_, _) => { pager.Reset(); await LoadAsync(); });
        pager.Changed += async () => await LoadAsync();
        toolbar.Controls.AddRange([add, approve, receive, pay, cancel, suppliers, pager, export]);
        Controls.Add(Ui.TableHost(grid));
        Controls.Add(toolbar);
        Controls.Add(Ui.SearchBand(search));
        Controls.Add(ExpensesPanel.ModuleHeader("Purchases", status));
    }

    public async Task LoadAsync()
    {
        await Ui.Run(this, async () =>
        {
            string query = $"admin/purchase-orders?per_page=50&page={pager.Page}";
            if (!string.IsNullOrWhiteSpace(search.Query))
            {
                query += $"&search={Uri.EscapeDataString(search.Query)}";
            }

            var payload = await ApiClient.Instance.GetAsync<ApiList<PurchaseOrderRecord>>(query);
            orders = payload.Data;
            pager.Bind(payload.Meta);
            grid.DataSource = orders.Select(order => new
            {
                order.PurchaseNumber,
                Supplier = order.Supplier?.Name,
                order.Status,
                Total = Ui.Money(order.GrandTotal, order.CurrencyCode)
            }).ToList();
            status.Text = $"{payload.Meta?.Total ?? orders.Count} purchase order(s)";
        }, status);
    }

    private PurchaseOrderRecord? Selected()
    {
        string? number = grid.CurrentRow?.Cells["PurchaseNumber"].Value?.ToString();
        return orders.FirstOrDefault(item => item.PurchaseNumber == number);
    }

    private async Task PostSelected(string action)
    {
        PurchaseOrderRecord? order = Selected();
        if (order is null)
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PostAsync($"admin/purchase-orders/{order.Id}/{action}");
            await LoadAsync();
        });
    }

    private async Task ReceiveAsync()
    {
        PurchaseOrderRecord? order = Selected();
        if (order is null)
        {
            return;
        }

        var detail = await ApiClient.Instance.GetAsync<ApiEnvelope<PurchaseOrderRecord>>($"admin/purchase-orders/{order.Id}");
        if (detail.Data?.Items.Count == 0)
        {
            return;
        }

        using var picker = new WarehousePicker("Receive into warehouse");
        if (picker.ShowDialog(this) != DialogResult.OK)
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            var receipt = await ApiClient.Instance.PostAsync<ApiEnvelope<IdentifiedRecord>>("admin/purchase-receipts", new
            {
                purchase_order_id = order.Id,
                warehouse_id = picker.WarehouseId,
                items = detail.Data!.Items.Select(item => new
                {
                    purchase_order_item_id = item.Id,
                    quantity = item.OrderedQuantity,
                    unit_cost = item.UnitCost
                })
            });

            if (receipt.Data is not null)
            {
                await ApiClient.Instance.PostAsync($"admin/purchase-receipts/{receipt.Data.Id}/post");
            }

            await LoadAsync();
        });
    }

    private async Task PayAsync()
    {
        PurchaseOrderRecord? order = Selected();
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
            await ApiClient.Instance.PostAsync($"admin/purchase-orders/{order.Id}/payments", dialog.Payload);
            Ui.Notice(this, "Supplier payment recorded.");
        });
    }
}

internal sealed class PurchaseOrderDialog : Form
{
    private readonly ComboBox supplierBox = Ui.Combo(320);
    private readonly ComboBox itemBox = Ui.Combo(320);
    private readonly ComboBox currencyBox = Ui.Combo(140);
    private readonly NumericUpDown qty = Ui.Number();
    private readonly NumericUpDown cost = Ui.Number();

    public PurchaseOrderDialog()
    {
        Text = "New purchase order";
        Size = new Size(420, 440);
        StartPosition = FormStartPosition.CenterParent;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        BackColor = Ui.Cream;
        var save = Ui.Primary("Create & add line");
        save.Click += async (_, _) => await SaveAsync();
        var layout = new FlowLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(24), FlowDirection = FlowDirection.TopDown };
        layout.Controls.AddRange([
            Ui.Hint("Supplier"), supplierBox,
            Ui.Hint("Item"), itemBox,
            Ui.Hint("Quantity"), qty,
            Ui.Hint("Unit cost"), cost,
            Ui.Hint("Currency"), currencyBox,
            save
        ]);
        Controls.Add(layout);
        Shown += async (_, _) =>
        {
            supplierBox.DataSource = (await ApiClient.Instance.GetAsync<ApiList<SupplierRecord>>("admin/suppliers?per_page=100")).Data;
            itemBox.DataSource = (await ApiClient.Instance.GetAsync<ApiList<InventoryItemRecord>>("admin/inventory-items?per_page=200")).Data;
            currencyBox.DataSource = (await ApiClient.Instance.GetAsync<ApiEnvelope<List<CurrencyOption>>>("admin/currencies")).Data;
            currencyBox.DisplayMember = nameof(CurrencyOption.Code);
        };
    }

    private async Task SaveAsync()
    {
        if (supplierBox.SelectedItem is not SupplierRecord supplier || itemBox.SelectedItem is not InventoryItemRecord item)
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PostAsync("admin/purchase-orders", new
            {
                supplier_id = supplier.Id,
                currency_code = (currencyBox.SelectedItem as CurrencyOption)?.Code ?? "USD",
                items = new[]
                {
                    new { inventory_item_id = item.Id, ordered_quantity = qty.Value, unit_cost = cost.Value }
                }
            });
            DialogResult = DialogResult.OK;
        });
    }
}

internal sealed class SupplierDialog : Form
{
    private readonly TextBox code = Ui.Field(240);
    private readonly TextBox name = Ui.Field(240);
    private readonly TextBox phone = Ui.Field(180);
    private readonly DataGridView grid = Ui.Grid();

    public SupplierDialog()
    {
        Text = "Suppliers";
        Size = new Size(720, 520);
        StartPosition = FormStartPosition.CenterParent;
        BackColor = Ui.Cream;
        var save = Ui.Primary("Add supplier");
        save.Click += async (_, _) =>
        {
            await ApiClient.Instance.PostAsync("admin/suppliers", new
            {
                supplier_code = code.Text,
                name = name.Text,
                phone = phone.Text,
                is_active = true
            });
            await LoadAsync();
        };
        var top = new FlowLayoutPanel { Dock = DockStyle.Top, Height = 90, Padding = new Padding(12) };
        top.Controls.AddRange([Ui.Hint("Code"), code, Ui.Hint("Name"), name, Ui.Hint("Phone"), phone, save]);
        Controls.Add(grid);
        Controls.Add(top);
        Shown += async (_, _) => await LoadAsync();
    }

    private async Task LoadAsync()
    {
        grid.DataSource = (await ApiClient.Instance.GetAsync<ApiList<SupplierRecord>>("admin/suppliers?per_page=100")).Data;
    }
}
