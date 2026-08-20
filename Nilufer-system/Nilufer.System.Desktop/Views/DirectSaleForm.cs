using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

public sealed class DirectSaleForm : Form
{
    private readonly ComboBox itemBox = Ui.Combo(420);
    private readonly ComboBox warehouseBox = Ui.Combo(220);
    private readonly ComboBox currencyBox = Ui.Combo(140);
    private readonly TextBox customerName = Ui.Field(280);
    private readonly TextBox customerPhone = Ui.Field(200);
    private readonly TextBox customerEmail = Ui.Field(280);
    private readonly NumericUpDown quantity = Ui.Number();
    private readonly NumericUpDown unitPrice = Ui.Number();
    private readonly TextBox notes = Ui.Field(420);
    private readonly DataGridView lines = Ui.Grid();
    private readonly List<SaleLine> cart = [];
    private List<InventoryItemRecord> items = [];

    public DirectSaleForm()
    {
        Text = "New sale";
        Ui.StyleDialog(this, 860, 780);
        var post = Ui.Primary("Post sale", 160, 36);
        post.Click += async (_, _) => await PostSaleAsync();
        AcceptButton = post;

        var add = Ui.Ghost("Add line", 120, 36);
        add.Click += (_, _) => AddLine();

        var fields = new TableLayoutPanel
        {
            Dock = DockStyle.Top,
            AutoSize = true,
            ColumnCount = 2,
            RowCount = 6,
            Padding = new Padding(24, 16, 24, 8)
        };
        fields.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 60F));
        fields.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 40F));
        itemBox.Dock = DockStyle.Fill;
        warehouseBox.Dock = DockStyle.Fill;
        currencyBox.Dock = DockStyle.Fill;
        customerName.Dock = DockStyle.Fill;
        customerPhone.Dock = DockStyle.Fill;
        customerEmail.Dock = DockStyle.Fill;
        notes.Dock = DockStyle.Fill;

        fields.Controls.Add(Label("Product"), 0, 0);
        fields.SetColumnSpan(fields.GetControlFromPosition(0, 0)!, 2);
        fields.Controls.Add(itemBox, 0, 1);
        fields.SetColumnSpan(itemBox, 2);
        fields.Controls.Add(Label("Warehouse"), 0, 2);
        fields.Controls.Add(Label("Currency"), 1, 2);
        fields.Controls.Add(warehouseBox, 0, 3);
        fields.Controls.Add(currencyBox, 1, 3);
        fields.Controls.Add(Label("Customer"), 0, 4);
        fields.Controls.Add(Label("Phone"), 1, 4);
        fields.Controls.Add(customerName, 0, 5);
        fields.Controls.Add(customerPhone, 1, 5);

        var extra = new TableLayoutPanel
        {
            Dock = DockStyle.Top,
            AutoSize = true,
            ColumnCount = 3,
            RowCount = 4,
            Padding = new Padding(24, 0, 24, 8)
        };
        extra.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 25F));
        extra.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 25F));
        extra.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 50F));
        extra.Controls.Add(Label("Quantity"), 0, 0);
        extra.Controls.Add(Label("Unit price"), 1, 0);
        extra.Controls.Add(Label("Email"), 2, 0);
        extra.Controls.Add(quantity, 0, 1);
        extra.Controls.Add(unitPrice, 1, 1);
        extra.Controls.Add(customerEmail, 2, 1);
        extra.Controls.Add(Label("Notes"), 0, 2);
        extra.SetColumnSpan(notes, 3);
        extra.Controls.Add(notes, 0, 3);

        var actions = new FlowLayoutPanel
        {
            Dock = DockStyle.Top,
            AutoSize = true,
            Padding = new Padding(24, 0, 24, 8)
        };
        actions.Controls.Add(add);

        var header = new Panel { Dock = DockStyle.Top, AutoSize = true, Padding = new Padding(24, 16, 24, 0) };
        var title = Ui.Heading("Record a direct sale");
        title.Dock = DockStyle.Top;
        var eyebrow = Ui.Eyebrow("Counter");
        eyebrow.Dock = DockStyle.Top;
        header.Controls.Add(title);
        header.Controls.Add(eyebrow);

        Controls.Add(Ui.TableHost(lines));
        Controls.Add(actions);
        Controls.Add(extra);
        Controls.Add(fields);
        Controls.Add(header);
        Controls.Add(Ui.DialogFooter(post));
        Shown += async (_, _) => await LoadOptionsAsync();
    }

    private static Label Label(string text) => new()
    {
        Text = text,
        AutoSize = true,
        ForeColor = Ui.Mute,
        Font = Maison.Sans(8.5F, FontStyle.Bold),
        Padding = new Padding(0, 8, 0, 2)
    };

    private async Task LoadOptionsAsync()
    {
        await Ui.Run(this, async () =>
        {
            items = (await ApiClient.Instance.GetAsync<ApiList<InventoryItemRecord>>("admin/inventory-items?per_page=200")).Data
                .Where(item => item.IsActive)
                .ToList();
            itemBox.DataSource = items;
            warehouseBox.DataSource = (await ApiClient.Instance.GetAsync<ApiList<WarehouseOption>>("admin/warehouses?per_page=100")).Data;
            currencyBox.DataSource = (await ApiClient.Instance.GetAsync<ApiEnvelope<List<CurrencyOption>>>("admin/currencies")).Data;
            currencyBox.DisplayMember = nameof(CurrencyOption.Code);
        });
    }

    private void AddLine()
    {
        if (itemBox.SelectedItem is not InventoryItemRecord item || quantity.Value <= 0)
        {
            Ui.Notice(this, "Choose a product and quantity.", warning: true);
            return;
        }

        cart.Add(new SaleLine(item.Id, item.Name, quantity.Value, unitPrice.Value));
        RefreshLines();
    }

    private void RefreshLines()
    {
        lines.DataSource = null;
        lines.DataSource = cart.Select(line => new
        {
            line.Name,
            Qty = line.Quantity,
            Price = Ui.Money(line.UnitPrice),
            Total = Ui.Money(line.Quantity * line.UnitPrice)
        }).ToList();
    }

    private async Task PostSaleAsync()
    {
        if (warehouseBox.SelectedItem is not WarehouseOption warehouse)
        {
            Ui.Notice(this, "Choose a warehouse.", warning: true);
            return;
        }

        if (cart.Count == 0)
        {
            AddLine();
        }

        if (cart.Count == 0 || string.IsNullOrWhiteSpace(customerName.Text) || string.IsNullOrWhiteSpace(customerPhone.Text))
        {
            Ui.Notice(this, "Customer name, phone and a line are required.", warning: true);
            return;
        }

        await Ui.Run(this, async () =>
        {
            var order = await ApiClient.Instance.PostAsync<ApiEnvelope<OrderRecord>>("admin/orders/direct-sale", new
            {
                warehouse_id = warehouse.Id,
                customer_name = customerName.Text.Trim(),
                customer_phone = customerPhone.Text.Trim(),
                customer_email = string.IsNullOrWhiteSpace(customerEmail.Text) ? null : customerEmail.Text.Trim(),
                currency_code = (currencyBox.SelectedItem as CurrencyOption)?.Code ?? "USD",
                customer_notes = notes.Text,
                items = cart.Select(line => new
                {
                    inventory_item_id = line.InventoryItemId,
                    quantity = line.Quantity,
                    unit_price = line.UnitPrice
                }).ToList()
            });

            if (order.Data is not null)
            {
                PrintHelper.PrintReceipt(order.Data);
            }

            DialogResult = DialogResult.OK;
        });
    }

    private sealed record SaleLine(string InventoryItemId, string Name, decimal Quantity, decimal UnitPrice);
}
