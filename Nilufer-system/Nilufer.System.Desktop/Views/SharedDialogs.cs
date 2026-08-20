using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

internal sealed class WarehousePicker : Form
{
    private readonly ComboBox warehouse = Ui.Combo(280);

    public int WarehouseId { get; private set; }

    public WarehousePicker(string title = "Choose warehouse")
    {
        Text = title;
        Ui.StyleDialog(this, 360, 200);
        var save = Ui.Primary("Continue", 140, 36);
        save.Click += (_, _) =>
        {
            if (warehouse.SelectedItem is not WarehouseOption selected)
            {
                return;
            }

            WarehouseId = selected.Id;
            DialogResult = DialogResult.OK;
        };
        var layout = Ui.Stack();
        layout.Controls.AddRange([Ui.Hint("Warehouse"), warehouse]);
        Controls.Add(layout);
        Controls.Add(Ui.DialogFooter(save));
        Shown += async (_, _) =>
        {
            warehouse.DataSource = (await ApiClient.Instance.GetAsync<ApiList<WarehouseOption>>("admin/warehouses?per_page=100")).Data;
        };
    }
}

internal sealed class PaymentDialog : Form
{
    private readonly NumericUpDown amount = Ui.Number();
    private readonly ComboBox method = Ui.Combo(200);
    private readonly ComboBox currency = Ui.Combo(140);
    private readonly TextBox reference = Ui.Field(240);

    public object Payload { get; private set; } = new();

    public PaymentDialog(decimal suggested, string currencyCode = "USD")
    {
        Text = "Record payment";
        Ui.StyleDialog(this, 380, 360);
        amount.Value = suggested > 0 ? suggested : 1;
        method.Items.AddRange(["cash", "cash_on_delivery", "card", "bank_transfer", "whish", "stripe", "other"]);
        method.SelectedIndex = 0;
        var save = Ui.Primary("Save", 140, 36);
        save.Click += (_, _) =>
        {
            if (amount.Value <= 0)
            {
                return;
            }

            Payload = new
            {
                amount = amount.Value,
                method = method.SelectedItem?.ToString() ?? "cash",
                currency_code = (currency.SelectedItem as CurrencyOption)?.Code ?? currencyCode,
                reference = string.IsNullOrWhiteSpace(reference.Text) ? null : reference.Text.Trim()
            };
            DialogResult = DialogResult.OK;
        };
        var layout = Ui.Stack();
        layout.Controls.AddRange([
            Ui.Hint("Amount"), amount,
            Ui.Hint("Method"), method,
            Ui.Hint("Currency"), currency,
            Ui.Hint("Reference"), reference
        ]);
        Controls.Add(layout);
        Controls.Add(Ui.DialogFooter(save));
        Shown += async (_, _) =>
        {
            currency.DataSource = (await ApiClient.Instance.GetAsync<ApiEnvelope<List<CurrencyOption>>>("admin/currencies")).Data;
            currency.DisplayMember = nameof(CurrencyOption.Code);
        };
    }
}
