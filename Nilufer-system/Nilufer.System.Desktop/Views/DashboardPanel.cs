using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

public sealed class DashboardPanel : UserControl, IAsyncLoadable
{
    private readonly Label sales = ValueLabel();
    private readonly Label expenses = ValueLabel();
    private readonly Label inventory = ValueLabel();
    private readonly Label profit = ValueLabel();
    private readonly Label pendingValue = StatValue();
    private readonly Label stockValue = StatValue();
    private readonly Label status = Ui.Hint("Loading your financial performance…");
    private readonly FlowLayoutPanel alerts = new();
    private readonly TableLayoutPanel cards = new();
    private readonly Panel[] cardPanels = new Panel[4];

    public DashboardPanel()
    {
        Dock = DockStyle.Fill;
        BackColor = Ui.Cream;
        AutoScroll = true;
        Padding = new Padding(24, 18, 24, 18);

        var root = new TableLayoutPanel
        {
            Dock = DockStyle.Fill,
            ColumnCount = 1,
            RowCount = 3,
            BackColor = Ui.Cream
        };
        root.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        root.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        root.RowStyles.Add(new RowStyle(SizeType.Percent, 100F));
        root.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100F));

        var heading = Ui.Heading("Business overview");
        heading.Dock = DockStyle.Top;
        var greeting = new Label
        {
            Text = $"Good to see you, {SessionContext.DisplayName}.",
            ForeColor = Ui.Burgundy,
            Font = Maison.Sans(12F),
            AutoSize = true,
            Dock = DockStyle.Top,
            Padding = new Padding(0, 6, 0, 2)
        };
        status.Dock = DockStyle.Top;
        var intro = new Panel { AutoSize = true, Dock = DockStyle.Fill, Padding = new Padding(0, 0, 0, 8) };
        intro.Controls.Add(status);
        intro.Controls.Add(greeting);
        intro.Controls.Add(heading);

        cards.Dock = DockStyle.Top;
        cards.Height = 150;
        cards.ColumnCount = 4;
        cards.RowCount = 1;
        cards.Margin = new Padding(0, 4, 0, 8);
        for (int i = 0; i < 4; i++)
        {
            cards.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 25F));
        }

        cardPanels[0] = Card("TODAY'S SALES", sales, "Completed orders");
        cardPanels[1] = Card("MONTHLY EXPENSES", expenses, "Posted operating costs");
        cardPanels[2] = Card("INVENTORY VALUE", inventory, "Materials and finished goods");
        cardPanels[3] = Card("NET PROFIT", profit, "Current month");
        for (int i = 0; i < 4; i++)
        {
            cards.Controls.Add(cardPanels[i], i, 0);
        }

        root.Controls.Add(intro, 0, 0);
        root.Controls.Add(cards, 0, 1);
        root.Controls.Add(BuildAttention(), 0, 2);
        Controls.Add(root);

        Resize += (_, _) => LayoutCards();
        HandleCreated += (_, _) => LayoutCards();
    }

    private Control BuildAttention()
    {
        var host = new Panel { Dock = DockStyle.Fill, Padding = new Padding(0, 10, 8, 0), BackColor = Ui.Cream };

        var eyebrow = Ui.Eyebrow("Atelier");
        eyebrow.Dock = DockStyle.Top;
        var recent = new Label
        {
            Text = "Needs attention",
            ForeColor = Ui.Ink,
            Font = Ui.Display(22F),
            AutoSize = true,
            Dock = DockStyle.Top,
            Padding = new Padding(0, 2, 0, 12)
        };

        var stats = new TableLayoutPanel
        {
            Dock = DockStyle.Top,
            Height = 136,
            ColumnCount = 2,
            RowCount = 1,
            BackColor = Ui.Cream
        };
        stats.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 50F));
        stats.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 50F));
        stats.Controls.Add(Card("PENDING WEBSITE ORDERS", pendingValue, "Waiting to be confirmed or fulfilled"), 0, 0);
        stats.Controls.Add(Card("LOW STOCK", stockValue, "Materials below minimum"), 1, 0);

        var listHeader = new Label
        {
            Text = "Stock to restore",
            ForeColor = Ui.Ink,
            Font = Maison.Sans(10F, FontStyle.Bold),
            AutoSize = true,
            Dock = DockStyle.Top,
            Padding = new Padding(4, 16, 0, 8)
        };

        alerts.Dock = DockStyle.Fill;
        alerts.AutoScroll = true;
        alerts.WrapContents = false;
        alerts.FlowDirection = FlowDirection.TopDown;
        alerts.BackColor = Ui.Cream;
        alerts.Padding = new Padding(0, 0, 8, 8);

        alerts.Resize += (_, _) =>
        {
            foreach (Control child in alerts.Controls)
            {
                child.Width = Math.Max(320, alerts.ClientSize.Width - 24);
            }
        };

        host.Controls.Add(alerts);
        host.Controls.Add(listHeader);
        host.Controls.Add(stats);
        host.Controls.Add(recent);
        host.Controls.Add(eyebrow);
        return host;
    }

    private void LayoutCards()
    {
        int width = Math.Max(ClientSize.Width, 400);
        int columns = width >= 1180 ? 4 : width >= 820 ? 2 : 1;
        cards.Controls.Clear();
        cards.ColumnStyles.Clear();
        cards.RowStyles.Clear();
        cards.ColumnCount = columns;
        cards.RowCount = (int)Math.Ceiling(4d / columns);
        for (int i = 0; i < columns; i++)
        {
            cards.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100F / columns));
        }

        for (int i = 0; i < cards.RowCount; i++)
        {
            cards.RowStyles.Add(new RowStyle(SizeType.Percent, 100F / cards.RowCount));
        }

        cards.Height = 148 * cards.RowCount;
        for (int i = 0; i < cardPanels.Length; i++)
        {
            cards.Controls.Add(cardPanels[i], i % columns, i / columns);
        }
    }

    public async Task LoadAsync()
    {
        await Ui.Run(this, async () =>
        {
            var envelope = await ApiClient.Instance.GetAsync<ApiEnvelope<DashboardSnapshot>>("admin/dashboard");
            DashboardSnapshot data = envelope.Data ?? new DashboardSnapshot();
            sales.Text = Ui.Money(data.SalesToday);
            expenses.Text = Ui.Money(data.MonthlyExpenses);
            inventory.Text = Ui.Money(data.InventoryValue);
            profit.Text = Ui.Money(data.NetProfit);
            pendingValue.Text = data.PendingOrders.ToString("N0");
            stockValue.Text = data.LowStockCount.ToString("N0");
            status.Text = $"Updated {DateTime.Now:dddd, d MMMM yyyy · h:mm tt}";
            BindAlerts(data.LowStockItems);
        }, status);
    }

    private void BindAlerts(List<LowStockItem> items)
    {
        alerts.Controls.Clear();
        if (items.Count == 0)
        {
            alerts.Controls.Add(QuietRow("Inventory is within minimums.", "Nothing needs restocking today."));
            return;
        }

        foreach (LowStockItem item in items.Take(8))
        {
            alerts.Controls.Add(AlertRow(
                item.Name ?? "Material",
                $"{Ui.Qty(item.Quantity)} on hand",
                $"Minimum {Ui.Qty(item.MinimumStock)}"));
        }
    }

    private Control QuietRow(string title, string detail)
    {
        var row = RowShell();
        row.Controls.Add(RowText(title, Ui.Ink, Maison.Sans(10.5F, FontStyle.Bold), ContentAlignment.MiddleLeft));
        row.Controls.Add(RowText(detail, Ui.Mute, Maison.Sans(9F), ContentAlignment.MiddleRight));
        return row;
    }

    private Control AlertRow(string name, string onHand, string minimum)
    {
        var row = RowShell();
        var grid = new TableLayoutPanel
        {
            Dock = DockStyle.Fill,
            ColumnCount = 2,
            RowCount = 1,
            BackColor = Color.Transparent
        };
        grid.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 62F));
        grid.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 38F));
        var copy = new Panel { Dock = DockStyle.Fill, BackColor = Color.Transparent, Padding = new Padding(4, 6, 8, 4) };
        copy.Controls.Add(new Label
        {
            Text = minimum,
            Dock = DockStyle.Bottom,
            Height = 20,
            ForeColor = Ui.Mute,
            Font = Maison.Sans(8.5F),
            BackColor = Color.Transparent
        });
        copy.Controls.Add(new Label
        {
            Text = name,
            Dock = DockStyle.Fill,
            ForeColor = Ui.Ink,
            Font = Maison.Sans(11F, FontStyle.Bold),
            BackColor = Color.Transparent
        });
        var qty = new Label
        {
            Text = onHand,
            Dock = DockStyle.Fill,
            ForeColor = Ui.Rose,
            Font = Maison.Sans(12F, FontStyle.Bold),
            TextAlign = ContentAlignment.MiddleRight,
            BackColor = Color.Transparent,
            Padding = new Padding(8, 0, 8, 0)
        };
        grid.Controls.Add(copy, 0, 0);
        grid.Controls.Add(qty, 1, 0);
        row.Controls.Add(grid);
        return row;
    }

    private Panel RowShell()
    {
        var row = new ShadowCard
        {
            Width = Math.Max(320, alerts.ClientSize.Width - 24),
            Height = 76,
            Margin = new Padding(0, 0, 8, 10),
            Padding = new Padding(8, 4, 8, 4)
        };
        return row;
    }

    private static Label RowText(string text, Color color, Font font, ContentAlignment align) => new()
    {
        Text = text,
        ForeColor = color,
        Font = font,
        Dock = align == ContentAlignment.MiddleRight ? DockStyle.Right : DockStyle.Fill,
        Width = 160,
        TextAlign = align,
        BackColor = Color.Transparent,
        Padding = new Padding(8, 0, 4, 0)
    };

    private static Label ValueLabel() => new()
    {
        Text = "Loading…",
        ForeColor = Ui.Burgundy,
        Font = Maison.Display(22F, FontStyle.Bold),
        AutoSize = false,
        Dock = DockStyle.Fill,
        BackColor = Color.Transparent,
        TextAlign = ContentAlignment.MiddleLeft,
        Padding = new Padding(16, 0, 8, 0)
    };

    private static Label StatValue() => new()
    {
        Text = "—",
        ForeColor = Ui.Burgundy,
        Font = Maison.Display(22F, FontStyle.Bold),
        AutoSize = false,
        Dock = DockStyle.Fill,
        BackColor = Color.Transparent,
        TextAlign = ContentAlignment.MiddleLeft,
        Padding = new Padding(16, 0, 8, 0)
    };

    private static Panel Card(string title, Label value, string hint)
    {
        var card = new ShadowCard
        {
            Dock = DockStyle.Fill,
            Margin = new Padding(0, 0, 14, 14),
            MinimumSize = new Size(180, 118)
        };
        var titleLabel = new Label
        {
            Text = title,
            ForeColor = Ui.Rose,
            Font = Maison.Sans(8F, FontStyle.Bold),
            Dock = DockStyle.Top,
            Height = 26,
            BackColor = Color.Transparent,
            Padding = new Padding(2, 2, 4, 0)
        };
        var hintLabel = new Label
        {
            Text = hint,
            ForeColor = Ui.Mute,
            Font = Maison.Sans(8.5F),
            Dock = DockStyle.Bottom,
            Height = 24,
            BackColor = Color.Transparent,
            Padding = new Padding(2, 0, 4, 2)
        };
        value.Padding = new Padding(2, 0, 4, 0);
        card.Controls.Add(value);
        card.Controls.Add(hintLabel);
        card.Controls.Add(titleLabel);
        return card;
    }
}
