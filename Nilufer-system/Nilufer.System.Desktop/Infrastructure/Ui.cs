using System.Drawing.Drawing2D;
using System.Globalization;
using System.Reflection;
using System.Text.RegularExpressions;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Infrastructure;

internal static class Ui
{
    public static readonly Color Burgundy = Color.FromArgb(33, 25, 22);
    public static readonly Color BurgundyHover = Color.FromArgb(58, 42, 38);
    public static readonly Color Cream = Color.FromArgb(248, 245, 239);
    public static readonly Color Paper = Color.FromArgb(248, 245, 239);
    public static readonly Color Gold = Color.FromArgb(169, 134, 85);
    public static readonly Color Ink = Color.FromArgb(33, 25, 22);
    public static readonly Color Mute = Color.FromArgb(89, 68, 61);
    public static readonly Color Rose = Color.FromArgb(140, 52, 70);
    public static readonly Color Blush = Color.FromArgb(234, 222, 209);
    public static readonly Color Ivory = Color.FromArgb(241, 231, 220);

    public static Font Serif(float size, FontStyle style = FontStyle.Regular) =>
        Maison.Serif(size, style);

    public static Font Display(float size, FontStyle style = FontStyle.Regular) =>
        Maison.Display(size, style);

    public static LuxuryButton Primary(string text, int width = 160, int height = 36)
    {
        var button = Ghost(text, width, height);
        button.BackColor = Burgundy;
        button.ForeColor = Cream;
        button.Tracked = true;
        button.Font = Maison.Sans(8F, FontStyle.Bold);
        return button;
    }

    public static LuxuryButton Ghost(string text, int width = 140, int height = 36)
    {
        return new LuxuryButton
        {
            Text = text,
            Size = new Size(width, height),
            BackColor = Blush,
            ForeColor = Burgundy,
            Font = Maison.Sans(8.5F, FontStyle.Bold)
        };
    }

    public static LuxuryButton Nav(string text, string glyph, int width = 204, int height = 42)
    {
        return new LuxuryButton
        {
            Text = text,
            Glyph = glyph,
            Size = new Size(width, height),
            Margin = new Padding(4, 2, 4, 2),
            TextAlign = ContentAlignment.MiddleLeft,
            Padding = new Padding(48, 0, 8, 0),
            BackColor = Burgundy,
            ForeColor = Ivory,
            Font = Maison.Sans(9F),
            CornerRadius = 11
        };
    }

    public static LuxuryTabControl Tabs() => new() { Dock = DockStyle.Fill, BackColor = Cream };

    public static Label Heading(string text) => new()
    {
        Text = text,
        AutoSize = true,
        ForeColor = Ink,
        Font = Display(28F),
        UseMnemonic = false
    };

    public static Label Eyebrow(string text) => new()
    {
        Text = text.ToUpperInvariant(),
        AutoSize = true,
        ForeColor = Rose,
        Font = Maison.Sans(8F),
        Margin = new Padding(0, 0, 0, 2)
    };

    public static Label Hint(string text) => new()
    {
        Text = text,
        AutoSize = true,
        ForeColor = Mute,
        Font = Maison.Sans(9F),
        Margin = new Padding(0, 10, 0, 4)
    };

    public static TextBox Field(int width = 260) => new LuxuryTextBox
    {
        Width = width
    };

    public static SearchBar Search(int width = 420) => new()
    {
        Width = width,
        Margin = new Padding(0, 4, 12, 4)
    };

    public static Panel SearchBand(SearchBar search)
    {
        var band = new Panel
        {
            Dock = DockStyle.Top,
            Height = 68,
            Padding = new Padding(16, 8, 16, 8),
            BackColor = Cream
        };
        search.Dock = DockStyle.Fill;
        search.Margin = Padding.Empty;
        band.Controls.Add(search);
        return band;
    }

    public static void Notice(Control host, string message, bool warning = false) =>
        Toast.Show(host, message, warning);

    public static Panel Kpi(string label, string value)
    {
        var card = new ShadowCard { Width = 228, Height = 126, Margin = new Padding(0, 0, 12, 12) };
        var title = new Label
        {
            Text = label.ToUpperInvariant(),
            Dock = DockStyle.Top,
            Height = 22,
            Font = Maison.Sans(7.5F, FontStyle.Bold),
            ForeColor = Rose,
            BackColor = Color.Transparent
        };
        var amount = new Label
        {
            Text = value,
            Dock = DockStyle.Fill,
            Font = Display(20F),
            ForeColor = Ink,
            TextAlign = ContentAlignment.MiddleLeft,
            AutoEllipsis = false,
            BackColor = Color.Transparent
        };
        card.Controls.Add(amount);
        card.Controls.Add(title);
        return card;
    }

    public static string Qty(decimal value) =>
        value == decimal.Truncate(value) ? value.ToString("0") : value.ToString("0.##");

    public static ComboBox Combo(int width = 260) => new()
    {
        Width = width,
        DropDownStyle = ComboBoxStyle.DropDownList,
        Font = Maison.Sans(10F),
        FlatStyle = FlatStyle.Flat,
        BackColor = Color.FromArgb(252, 249, 244),
        ForeColor = Ink
    };

    public static NumericUpDown Number(decimal max = 1000000, int decimals = 2) => new()
    {
        Maximum = max,
        DecimalPlaces = decimals,
        ThousandsSeparator = true,
        Width = 140,
        Font = Maison.Sans(10F),
    };

    public static void StyleDialog(Form form, int width, int height)
    {
        form.StartPosition = FormStartPosition.CenterParent;
        form.FormBorderStyle = FormBorderStyle.Sizable;
        form.MaximizeBox = true;
        form.MinimizeBox = true;
        form.ShowInTaskbar = false;
        form.BackColor = Cream;
        form.AutoScaleMode = AutoScaleMode.Dpi;
        form.AutoScaleDimensions = new SizeF(96F, 96F);
        form.MinimumSize = new Size(Math.Min(width, 420), Math.Min(height, 320));
        form.ClientSize = new Size(width, height);
        form.AutoScroll = true;
        Chrome.Apply(form);
    }

    public static FlowLayoutPanel Toolbar() => new()
    {
        Dock = DockStyle.Top,
        AutoSize = true,
        AutoSizeMode = AutoSizeMode.GrowAndShrink,
        WrapContents = true,
        Padding = new Padding(16, 8, 16, 8),
        Margin = new Padding(0),
        BackColor = Cream
    };

    public static void FitWindow(Form form, int minWidth = 880, int minHeight = 560)
    {
        form.AutoScaleMode = AutoScaleMode.Dpi;
        form.AutoScaleDimensions = new SizeF(96F, 96F);
        form.MinimumSize = new Size(minWidth, minHeight);
    }

    public static FlowLayoutPanel Stack() => new()
    {
        Dock = DockStyle.Fill,
        AutoScroll = true,
        WrapContents = false,
        FlowDirection = FlowDirection.TopDown,
        Padding = new Padding(28, 18, 12, 12)
    };

    public static Panel DialogFooter(Button primary, Button? secondary = null)
    {
        var footer = new Panel
        {
            Dock = DockStyle.Bottom,
            Height = 72,
            BackColor = Paper,
            Padding = new Padding(20, 16, 20, 16)
        };

        primary.Anchor = AnchorStyles.Right | AnchorStyles.Top;
        primary.Location = new Point(footer.Width - primary.Width - 20, 16);
        footer.Resize += (_, _) =>
        {
            primary.Location = new Point(footer.ClientSize.Width - primary.Width - 20, 16);
            if (secondary is not null)
            {
                secondary.Location = new Point(primary.Left - secondary.Width - 10, 16);
            }
        };

        footer.Controls.Add(primary);
        if (secondary is not null)
        {
            footer.Controls.Add(secondary);
        }

        return footer;
    }

    public static DataGridView Grid()
    {
        var grid = new DataGridView
        {
            Dock = DockStyle.Fill,
            AutoGenerateColumns = true,
            ReadOnly = true,
            AllowUserToAddRows = false,
            AllowUserToDeleteRows = false,
            AllowUserToResizeRows = false,
            AllowUserToResizeColumns = true,
            AllowUserToOrderColumns = false,
            SelectionMode = DataGridViewSelectionMode.FullRowSelect,
            MultiSelect = false,
            RowHeadersVisible = false,
            BackgroundColor = Paper,
            BorderStyle = BorderStyle.None,
            CellBorderStyle = DataGridViewCellBorderStyle.SingleHorizontal,
            GridColor = Color.FromArgb(228, 217, 204),
            EnableHeadersVisualStyles = false,
            ColumnHeadersHeight = 46,
            ColumnHeadersHeightSizeMode = DataGridViewColumnHeadersHeightSizeMode.DisableResizing,
            ColumnHeadersBorderStyle = DataGridViewHeaderBorderStyle.None,
            RowTemplate = { Height = 42 },
            AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.None,
            AutoSizeRowsMode = DataGridViewAutoSizeRowsMode.None,
            ScrollBars = ScrollBars.Both,
            ShowCellToolTips = true,
            StandardTab = true
        };
        typeof(DataGridView).GetProperty("DoubleBuffered", BindingFlags.Instance | BindingFlags.NonPublic)?.SetValue(grid, true);

        grid.ColumnHeadersDefaultCellStyle = new DataGridViewCellStyle
        {
            BackColor = Burgundy,
            ForeColor = Cream,
            SelectionBackColor = Burgundy,
            SelectionForeColor = Cream,
            Font = Maison.Sans(8.5F, FontStyle.Bold),
            WrapMode = DataGridViewTriState.False,
            Alignment = DataGridViewContentAlignment.MiddleLeft,
            Padding = new Padding(10, 0, 8, 0)
        };
        grid.DefaultCellStyle = new DataGridViewCellStyle
        {
            BackColor = Paper,
            ForeColor = Color.FromArgb(64, 46, 40),
            SelectionBackColor = Blush,
            SelectionForeColor = Ink,
            Font = Maison.Sans(9.5F),
            WrapMode = DataGridViewTriState.False,
            Alignment = DataGridViewContentAlignment.MiddleLeft,
            Padding = new Padding(10, 0, 8, 0)
        };
        grid.AlternatingRowsDefaultCellStyle = new DataGridViewCellStyle
        {
            BackColor = Color.FromArgb(244, 238, 230),
            ForeColor = Color.FromArgb(64, 46, 40),
            SelectionBackColor = Blush,
            SelectionForeColor = Ink,
            WrapMode = DataGridViewTriState.False,
            Padding = new Padding(10, 0, 8, 0)
        };

        bool fitting = false;
        void Fit()
        {
            if (fitting || !grid.IsHandleCreated || grid.Columns.Count == 0)
            {
                return;
            }

            fitting = true;
            try
            {
                LayoutColumns(grid);
            }
            finally
            {
                fitting = false;
            }
        }

        grid.ColumnAdded += (_, e) =>
        {
            e.Column.HeaderCell.Style.BackColor = Burgundy;
            e.Column.HeaderCell.Style.ForeColor = Cream;
            e.Column.HeaderCell.Style.SelectionBackColor = Burgundy;
            e.Column.HeaderCell.Style.SelectionForeColor = Cream;
            e.Column.SortMode = DataGridViewColumnSortMode.Automatic;
            e.Column.Resizable = DataGridViewTriState.True;
            e.Column.MinimumWidth = 88;
        };
        grid.CellFormatting += FormatGridCell;
        grid.CellPainting += PaintStatusPill;
        grid.Paint += (_, e) =>
        {
            if (grid.Rows.Count > 0 || grid.ColumnHeadersHeight >= grid.Height)
            {
                return;
            }

            Rectangle area = new(0, grid.ColumnHeadersHeight, grid.ClientSize.Width, grid.ClientSize.Height - grid.ColumnHeadersHeight);
            TextRenderer.DrawText(
                e.Graphics,
                "Nothing to show yet.",
                Maison.Sans(11F),
                area,
                Mute,
                TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
        };
        grid.DataBindingComplete += (_, _) =>
        {
            grid.ClearSelection();
            grid.CurrentCell = null;
            Fit();
        };
        grid.SizeChanged += (_, _) => Fit();

        return grid;
    }

    public static Panel TableHost(Control grid)
    {
        var host = new Panel
        {
            Dock = DockStyle.Fill,
            Padding = new Padding(16, 4, 16, 14),
            BackColor = Cream
        };
        grid.Dock = DockStyle.Fill;
        host.Controls.Add(grid);
        return host;
    }

    private static void PaintStatusPill(object? sender, DataGridViewCellPaintingEventArgs e)
    {
        if (sender is not DataGridView grid || e.RowIndex < 0 || e.ColumnIndex < 0)
        {
            return;
        }

        if (!IsStatusColumn(grid.Columns[e.ColumnIndex].Name))
        {
            return;
        }

        e.Handled = true;
        e.PaintBackground(e.ClipBounds, true);
        string text = Convert.ToString(e.FormattedValue) ?? "";
        if (string.IsNullOrWhiteSpace(text))
        {
            return;
        }

        Size size = TextRenderer.MeasureText(text, Maison.Sans(8F, FontStyle.Bold));
        var pill = new Rectangle(
            e.CellBounds.X + 10,
            e.CellBounds.Y + (e.CellBounds.Height - 24) / 2,
            Math.Min(e.CellBounds.Width - 20, size.Width + 18),
            24);
        if (e.Graphics is not Graphics graphics)
        {
            return;
        }

        using var path = Maison.Round(pill, 12);
        using var fill = new SolidBrush(StatusWash(text));
        graphics.SmoothingMode = SmoothingMode.AntiAlias;
        graphics.FillPath(fill, path);
        TextRenderer.DrawText(
            graphics,
            text,
            Maison.Sans(8F, FontStyle.Bold),
            pill,
            StatusInk(text),
            TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
    }

    private static Color StatusWash(string value) => value.Replace('_', ' ').ToLowerInvariant() switch
    {
        "completed" or "paid" or "fulfilled" or "posted" or "active" or "delivered" => Color.FromArgb(214, 226, 208),
        "pending" or "unfulfilled" or "unpaid" or "unpaid cod" => Color.FromArgb(236, 214, 208),
        "cancelled" or "canceled" or "void" or "inactive" or "archived" => Color.FromArgb(228, 220, 214),
        _ => Blush
    };

    private static void FormatGridCell(object? sender, DataGridViewCellFormattingEventArgs e)
    {
        if (sender is not DataGridView grid || e.ColumnIndex < 0 || e.Value is null)
        {
            return;
        }

        string name = grid.Columns[e.ColumnIndex].Name;
        if (e.Value is not string raw || string.IsNullOrWhiteSpace(raw))
        {
            return;
        }

        if (IsStatusColumn(name) && e.CellStyle is not null)
        {
            e.CellStyle.ForeColor = StatusInk(raw);
            e.CellStyle.Font = Maison.Sans(9F, FontStyle.Bold);
        }

        if (IsDateColumn(name))
        {
            e.Value = When(raw);
            e.FormattingApplied = true;
        }
        else if (IsCodeColumn(name))
        {
            e.Value = Humanize(raw);
            e.FormattingApplied = true;
        }
    }

    private static void LayoutColumns(DataGridView grid)
    {
        int available = grid.ClientSize.Width - 2;
        if (available < 80 || grid.Columns.Count == 0)
        {
            return;
        }

        if (grid.Rows.Count * grid.RowTemplate.Height + grid.ColumnHeadersHeight > grid.ClientSize.Height)
        {
            available -= SystemInformation.VerticalScrollBarWidth;
        }

        grid.AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.None;
        var widths = new int[grid.Columns.Count];
        int total = 0;
        for (int index = 0; index < grid.Columns.Count; index++)
        {
            DataGridViewColumn column = grid.Columns[index];
            column.HeaderText = HumanHeader(column.Name);
            int header = TextRenderer.MeasureText(column.HeaderText, grid.ColumnHeadersDefaultCellStyle.Font).Width + 32;
            int cells = 80;
            try
            {
                cells = column.GetPreferredWidth(DataGridViewAutoSizeColumnMode.AllCellsExceptHeader, true);
            }
            catch (InvalidOperationException)
            {
            }

            int width = Math.Max(header, cells);
            if (IsDateColumn(column.Name))
            {
                width = Math.Max(width, TextRenderer.MeasureText("31 Dec 2026  23:59", grid.DefaultCellStyle.Font).Width + 36);
            }

            if (IsStatusColumn(column.Name))
            {
                width = Math.Max(width, 128);
            }

            widths[index] = Math.Clamp(width, 92, 640);
            total += widths[index];
        }

        if (total < available && total > 0)
        {
            int leftover = available - total;
            int used = 0;
            for (int index = 0; index < widths.Length; index++)
            {
                int extra = (int)Math.Round(leftover * (widths[index] / (double)total));
                int next = widths[index] + extra;
                if (index == widths.Length - 1)
                {
                    next = available - used;
                }

                grid.Columns[index].Width = Math.Max(widths[index], next);
                used += grid.Columns[index].Width;
            }
        }
        else
        {
            for (int index = 0; index < widths.Length; index++)
            {
                grid.Columns[index].Width = widths[index];
            }
        }
    }

    public static string When(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return "";
        }

        if (DateTime.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out DateTime dateOnly))
        {
            return dateOnly.ToString("dd MMM yyyy", CultureInfo.InvariantCulture);
        }

        if (DateTimeOffset.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out DateTimeOffset stamp))
        {
            return stamp.ToLocalTime().ToString("dd MMM yyyy  HH:mm", CultureInfo.InvariantCulture);
        }

        if (DateTime.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out DateTime date))
        {
            return date.ToLocalTime().ToString("dd MMM yyyy  HH:mm", CultureInfo.InvariantCulture);
        }

        return value;
    }

    public static string Humanize(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return "";
        }

        string spaced = value.Replace('_', ' ').Replace('-', ' ');
        return CultureInfo.InvariantCulture.TextInfo.ToTitleCase(spaced);
    }

    private static string HumanHeader(string name) => name switch
    {
        "OrderNumber" => "Order number",
        "CustomerName" => "Customer",
        "TransactionNumber" => "Transaction",
        "TransactionDate" => "Date",
        "CreatedAt" => "Date",
        "LastLoginAt" or "LastLogin" => "Last login",
        "OnHand" => "On hand",
        _ => Regex.Replace(name, "(?<!^)([A-Z])", " $1")
    };

    private static bool IsDateColumn(string name) =>
        name is "Date" or "CreatedAt" or "TransactionDate" or "LastLogin" or "LastLoginAt" or "PlacedAt" or "ExpenseDate";

    private static bool IsCodeColumn(string name) =>
        name is "Source" or "Status" or "Method" or "Payment" or "Fulfillment" or "Type";

    private static bool IsStatusColumn(string name) =>
        name is "Status" or "Payment" or "Fulfillment";

    private static Color StatusInk(string value) => value.Replace('_', ' ').ToLowerInvariant() switch
    {
        "completed" or "paid" or "fulfilled" or "posted" or "active" or "delivered" => Color.FromArgb(70, 98, 62),
        "pending" or "unfulfilled" or "unpaid" or "unpaid cod" => Rose,
        "cancelled" or "canceled" or "void" or "inactive" or "archived" => Mute,
        _ => Ink
    };

    public static string Money(decimal amount, string currency = "USD")
    {
        return currency.ToUpperInvariant() switch
        {
            "LBP" => $"LBP {amount:N0}",
            "TRY" => $"₺ {amount:N2}",
            "EUR" => $"€ {amount:N2}",
            _ => $"$ {amount:N2}"
        };
    }

    public static async Task Run(Control host, Func<Task> action, Label? status = null)
    {
        try
        {
            host.UseWaitCursor = true;
            await action();
        }
        catch (ApiException exception)
        {
            if (status is not null)
            {
                status.Text = exception.Message;
            }

            if (!exception.IsUnauthorized)
            {
                Toast.Show(host, exception.Message, warning: true);
            }
        }
        catch (Exception exception)
        {
            Toast.Show(host, exception.Message, warning: true);
        }
        finally
        {
            host.UseWaitCursor = false;
        }
    }

    public static bool Confirm(string message, string title = "NİLÜFER")
    {
        return MessageBox.Show(message, title, MessageBoxButtons.YesNo, MessageBoxIcon.Question) == DialogResult.Yes;
    }

    public static string? Prompt(IWin32Window? owner, string title, string? initial = null)
    {
        using var form = new Form();
        form.Text = title;
        StyleDialog(form, 380, 180);
        var box = Field(320);
        box.Text = initial ?? string.Empty;
        box.Location = new Point(28, 24);
        var ok = Primary("Save", 120, 36);
        form.AcceptButton = ok;
        ok.Click += (_, _) => form.DialogResult = DialogResult.OK;
        form.Controls.Add(box);
        form.Controls.Add(DialogFooter(ok));
        return form.ShowDialog(owner) == DialogResult.OK ? box.Text.Trim() : null;
    }

    public static void ExportGrid(DataGridView grid, string title)
    {
        using var dialog = new SaveFileDialog
        {
            Filter = "CSV files (*.csv)|*.csv",
            FileName = $"{title.Replace(' ', '-')}-{DateTime.Now:yyyyMMdd}.csv"
        };

        if (dialog.ShowDialog() != DialogResult.OK)
        {
            return;
        }

        CsvExport.FromGrid(grid, dialog.FileName);
        Toast.Show(grid, $"Exported {title}");
    }
}

internal sealed class PageBar : FlowLayoutPanel
{
    private readonly Label label = Ui.Hint("Page 1");
    private readonly Button previous;
    private readonly Button next;

    public int Page { get; private set; } = 1;

    public int LastPage { get; private set; } = 1;

    public event Action? Changed;

    public PageBar()
    {
        WrapContents = false;
        AutoSize = true;
        previous = Ui.Ghost("Prev", 70, 32);
        next = Ui.Ghost("Next", 70, 32);
        previous.Click += (_, _) => Shift(-1);
        next.Click += (_, _) => Shift(1);
        Controls.AddRange([previous, label, next]);
    }

    public void Reset() => Page = 1;

    public void Bind(InventoryMeta? meta)
    {
        Page = meta?.CurrentPage ?? 1;
        LastPage = Math.Max(meta?.LastPage ?? 1, 1);
        int total = meta?.Total ?? 0;
        label.Text = $"Page {Page} / {LastPage} · {total}";
        previous.Enabled = Page > 1;
        next.Enabled = Page < LastPage;
    }

    private void Shift(int delta)
    {
        int nextPage = Math.Clamp(Page + delta, 1, Math.Max(LastPage, 1));
        if (nextPage == Page)
        {
            return;
        }

        Page = nextPage;
        Changed?.Invoke();
    }
}
