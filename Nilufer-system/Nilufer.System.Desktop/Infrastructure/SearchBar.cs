using System.Drawing.Drawing2D;

namespace Nilufer.System.Desktop.Infrastructure;

internal sealed class SearchBar : UserControl
{
    private readonly TextBox field = new()
    {
        BorderStyle = BorderStyle.None,
        BackColor = Color.FromArgb(252, 249, 244),
        ForeColor = Ui.Ink,
        Font = Maison.Sans(10.5F),
        PlaceholderText = "Search"
    };
    private readonly Label count = new()
    {
        AutoSize = true,
        ForeColor = Ui.Gold,
        Font = Maison.Sans(7.5F, FontStyle.Bold),
        TextAlign = ContentAlignment.MiddleRight,
        Visible = false
    };
    private readonly LuxuryButton clear = new()
    {
        Text = "×",
        Size = new Size(30, 30),
        CornerRadius = 15,
        BackColor = Ui.Blush,
        ForeColor = Ui.Ink,
        Font = Maison.Sans(12F),
        Visible = false
    };
    private readonly LuxuryButton find = Ui.Primary("Find", 86, 32);
    private bool armed;

    public event EventHandler? Submitted;
    public event EventHandler? Cleared;

    public string Query => field.Text.Trim();

    public string PlaceholderText
    {
        get => field.PlaceholderText ?? string.Empty;
        set => field.PlaceholderText = value;
    }

    public string ResultHint
    {
        get => count.Text;
        set
        {
            count.Text = string.IsNullOrWhiteSpace(value) ? string.Empty : value.ToUpperInvariant();
            count.Visible = count.Text.Length > 0;
            LayoutChildren();
        }
    }

    public SearchBar()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw, true);
        Height = 52;
        MinimumSize = new Size(280, 52);
        BackColor = Color.Transparent;
        find.CornerRadius = 16;
        find.Tracked = false;
        find.Margin = Padding.Empty;
        clear.Padding = new Padding(0);
        clear.Click += (_, _) => Clear();
        find.Click += (_, _) => Submitted?.Invoke(this, EventArgs.Empty);
        field.TextChanged += (_, _) =>
        {
            clear.Visible = field.Text.Length > 0;
            LayoutChildren();
        };
        field.GotFocus += (_, _) => Invalidate();
        field.LostFocus += (_, _) => Invalidate();
        field.KeyDown += (_, e) =>
        {
            if (e.KeyCode == Keys.Enter)
            {
                e.SuppressKeyPress = true;
                Submitted?.Invoke(this, EventArgs.Empty);
            }
            else if (e.KeyCode == Keys.Escape && field.Text.Length > 0)
            {
                e.SuppressKeyPress = true;
                Clear();
            }
        };
        Controls.AddRange([field, count, clear, find]);
    }

    public void Clear()
    {
        if (field.Text.Length == 0)
        {
            return;
        }

        field.Clear();
        Cleared?.Invoke(this, EventArgs.Empty);
        Submitted?.Invoke(this, EventArgs.Empty);
        field.Focus();
    }

    public void ArmLiveSearch(EventHandler handler)
    {
        if (armed)
        {
            return;
        }

        armed = true;
        var debounce = new global::System.Windows.Forms.Timer { Interval = 280 };
        debounce.Tick += (_, _) =>
        {
            debounce.Stop();
            handler(this, EventArgs.Empty);
        };
        field.TextChanged += (_, _) =>
        {
            debounce.Stop();
            debounce.Start();
        };
    }

    protected override void OnResize(EventArgs e)
    {
        base.OnResize(e);
        LayoutChildren();
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.Clear(Parent?.BackColor ?? Ui.Cream);

        Rectangle face = new(1, 1, Math.Max(8, Width - 3), Math.Max(8, Height - 3));
        using var path = Maison.Round(face, Math.Min(22, Height / 2));
        using var fill = new SolidBrush(Color.FromArgb(252, 249, 244));
        g.FillPath(fill, path);

        bool focus = field.Focused;
        if (focus)
        {
            using var glow = new Pen(Color.FromArgb(70, Ui.Gold), 4f);
            g.DrawPath(glow, path);
        }

        using var edge = new Pen(focus ? Ui.Gold : Color.FromArgb(48, Ui.Ink), focus ? 1.6f : 1f);
        g.DrawPath(edge, path);

        using var icons = Maison.Icon(12F);
        using var glyph = new SolidBrush(focus || field.Text.Length > 0 ? Ui.Gold : Ui.Mute);
        g.DrawString("\uE721", icons, glyph, 16, (Height - 18) / 2f);
    }

    private void LayoutChildren()
    {
        int top = Math.Max(8, (Height - 32) / 2);
        find.Location = new Point(Width - find.Width - 10, top);
        int right = find.Left - 8;
        if (count.Visible)
        {
            count.Location = new Point(right - count.Width, (Height - count.Height) / 2);
            right = count.Left - 8;
        }

        if (clear.Visible)
        {
            clear.Location = new Point(right - clear.Width, (Height - clear.Height) / 2);
            right = clear.Left - 6;
        }

        field.SetBounds(46, (Height - field.PreferredHeight) / 2, Math.Max(80, right - 46), field.PreferredHeight);
    }
}
