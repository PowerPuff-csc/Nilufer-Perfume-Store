using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

public sealed class ExpensesPanel : UserControl, IAsyncLoadable
{
    private readonly DataGridView grid = Ui.Grid();
    private readonly Label status = Ui.Hint("Loading expenses…");
    private List<ExpenseRecord> records = [];

    public ExpensesPanel()
    {
        Dock = DockStyle.Fill;
        BackColor = Ui.Cream;
        var header = ModuleHeader("Expenses", status);
        var toolbar = Ui.Toolbar();
        var add = Ui.Primary("+ Record expense");
        add.Click += async (_, _) =>
        {
            using var dialog = new ExpenseEntryDialog();
            if (dialog.ShowDialog(this) == DialogResult.OK)
            {
                await LoadAsync();
            }
        };
        var voidButton = Ui.Ghost("Void selected");
        voidButton.Click += async (_, _) => await VoidSelectedAsync();
        var attach = Ui.Ghost("Attach file");
        attach.Click += async (_, _) => await AttachAsync();
        var export = Ui.Ghost("Export CSV");
        export.Click += (_, _) => Ui.ExportGrid(grid, "expenses");
        toolbar.Controls.AddRange([add, voidButton, attach, export]);
        Controls.Add(Ui.TableHost(grid));
        Controls.Add(toolbar);
        Controls.Add(header);
    }

    public async Task LoadAsync()
    {
        await Ui.Run(this, async () =>
        {
            records = (await ApiClient.Instance.GetAsync<ApiList<ExpenseRecord>>("admin/expenses?per_page=100")).Data;
            grid.DataSource = records.Select(record => new
            {
                record.ExpenseNumber,
                Date = record.ExpenseDate,
                Category = record.Category?.Name,
                record.Description,
                Amount = Ui.Money(record.BaseAmount, record.CurrencyCode),
                record.PaymentMethod,
                record.Status
            }).ToList();
            status.Text = $"{records.Count} expense(s) loaded · Updated {DateTime.Now:h:mm tt}";
        }, status);
    }

    private async Task VoidSelectedAsync()
    {
        ExpenseRecord? record = Selected();
        if (record is null)
        {
            return;
        }

        if (!Ui.Confirm($"Void expense {record.ExpenseNumber}?"))
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PostAsync($"admin/expenses/{record.Id}/void");
            await LoadAsync();
        });
    }

    private async Task AttachAsync()
    {
        ExpenseRecord? record = Selected();
        if (record is null)
        {
            return;
        }

        using var dialog = new OpenFileDialog { Title = "Expense attachment" };
        if (dialog.ShowDialog(this) != DialogResult.OK)
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.UploadFileAsync($"admin/expenses/{record.Id}/attachments", dialog.FileName);
            Ui.Notice(this, "Attachment stored.");
        });
    }

    private ExpenseRecord? Selected()
    {
        if (grid.CurrentRow is null)
        {
            return null;
        }

        string? number = grid.CurrentRow.Cells["ExpenseNumber"].Value?.ToString();
        return records.FirstOrDefault(item => item.ExpenseNumber == number);
    }

    internal static Panel ModuleHeader(string title, Label status)
    {
        var panel = new Panel
        {
            Dock = DockStyle.Top,
            AutoSize = true,
            AutoSizeMode = AutoSizeMode.GrowAndShrink,
            BackColor = Ui.Paper,
            Padding = new Padding(24, 14, 24, 12)
        };
        var heading = Ui.Heading(title);
        heading.Dock = DockStyle.Top;
        var eyebrow = Ui.Eyebrow("NİLÜFER ATELIER");
        eyebrow.Dock = DockStyle.Top;
        status.AutoSize = true;
        status.Dock = DockStyle.Top;
        status.Padding = new Padding(2, 6, 0, 2);
        panel.Paint += (_, e) =>
        {
            using var gold = new Pen(Ui.Gold, 1.4f);
            int y = panel.ClientSize.Height - 2;
            e.Graphics.DrawLine(gold, 24, y, Math.Max(120, panel.ClientSize.Width / 6), y);
        };
        panel.Controls.Add(status);
        panel.Controls.Add(heading);
        panel.Controls.Add(eyebrow);
        return panel;
    }
}

internal sealed class ExpenseEntryDialog : Form
{
    private readonly ComboBox categoryBox = Ui.Combo(360);
    private readonly ComboBox currencyBox = Ui.Combo(140);
    private readonly NumericUpDown amount = Ui.Number();
    private readonly NumericUpDown rate = Ui.Number(100000, 4);
    private readonly TextBox description = Ui.Field(360);
    private readonly TextBox reference = Ui.Field(220);
    private readonly ComboBox method = Ui.Combo(160);
    private readonly DateTimePicker date = new() { Format = DateTimePickerFormat.Short, Width = 160 };

    public ExpenseEntryDialog()
    {
        Text = "Record expense";
        Ui.StyleDialog(this, 480, 640);
        rate.Value = 1;
        method.Items.AddRange(["cash", "card", "bank_transfer", "other"]);
        method.SelectedIndex = 0;
        var save = Ui.Primary("Save", 140, 40);
        save.Click += async (_, _) => await SaveAsync();
        AcceptButton = save;

        var layout = Ui.Stack();
        layout.Controls.AddRange([
            Ui.Hint("Category"), categoryBox,
            Ui.Hint("Date"), date,
            Ui.Hint("Description"), description,
            Ui.Hint("Amount"), amount,
            Ui.Hint("Currency"), currencyBox,
            Ui.Hint("Exchange rate to USD"), rate,
            Ui.Hint("Payment method"), method,
            Ui.Hint("Reference"), reference
        ]);
        Controls.Add(layout);
        Controls.Add(Ui.DialogFooter(save));
        Shown += async (_, _) => await LoadOptionsAsync();
    }

    private async Task LoadOptionsAsync()
    {
        categoryBox.DataSource = (await ApiClient.Instance.GetAsync<ApiList<ExpenseCategoryOption>>("admin/expense-categories?per_page=100")).Data;
        currencyBox.DataSource = (await ApiClient.Instance.GetAsync<ApiEnvelope<List<CurrencyOption>>>("admin/currencies")).Data;
        currencyBox.DisplayMember = nameof(CurrencyOption.Code);
    }

    private async Task SaveAsync()
    {
        if (categoryBox.SelectedItem is not ExpenseCategoryOption category)
        {
            return;
        }

        string currency = (currencyBox.SelectedItem as CurrencyOption)?.Code ?? "USD";
        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PostAsync("admin/expenses/direct", new
            {
                expense_category_id = category.Id,
                expense_date = date.Value.ToString("yyyy-MM-dd"),
                description = description.Text,
                amount = amount.Value,
                currency_code = currency,
                exchange_rate_to_base = rate.Value,
                payment_method = method.SelectedItem?.ToString() ?? "cash",
                reference = reference.Text
            });
            DialogResult = DialogResult.OK;
        });
    }
}
