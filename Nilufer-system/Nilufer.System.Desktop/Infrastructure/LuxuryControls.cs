using System.Drawing.Drawing2D;
using WinForms.Fluent;

namespace Nilufer.System.Desktop.Infrastructure;

internal sealed class LuxuryButton : Button
{
    private bool hover;
    private bool pressed;

    public int CornerRadius { get; set; } = 8;

    public bool Tracked { get; set; }

    public string Glyph { get; set; } = "";

    public bool Selected { get; set; }

    public int Badge { get; set; }

    public LuxuryButton()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw, true);
        FlatStyle = FlatStyle.Flat;
        FlatAppearance.BorderSize = 0;
        UseMnemonic = false;
        Cursor = Cursors.Hand;
        ForeColor = Ui.Ink;
        BackColor = Ui.Paper;
        Font = Maison.Sans(8.5F, FontStyle.Bold);
    }

    protected override void OnMouseEnter(EventArgs e)
    {
        hover = true;
        Invalidate();
        base.OnMouseEnter(e);
    }

    protected override void OnMouseLeave(EventArgs e)
    {
        hover = false;
        pressed = false;
        Invalidate();
        base.OnMouseLeave(e);
    }

    protected override void OnMouseDown(MouseEventArgs e)
    {
        pressed = true;
        Invalidate();
        base.OnMouseDown(e);
    }

    protected override void OnMouseUp(MouseEventArgs e)
    {
        pressed = false;
        Invalidate();
        base.OnMouseUp(e);
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.Clear(Parent?.BackColor ?? Ui.Cream);

        Color fill = BackColor;
        if (!Enabled)
        {
            fill = Color.FromArgb(180, fill);
        }
        else if (Selected)
        {
            fill = Color.FromArgb(48, 241, 231, 220);
        }
        else if (pressed)
        {
            fill = Color.FromArgb(32, 241, 231, 220);
        }
        else if (hover)
        {
            fill = BackColor.GetBrightness() < 0.35f
                ? Color.FromArgb(28, 241, 231, 220)
                : Color.FromArgb(255, 236, 226, 214);
        }

        Rectangle bounds = new(1, 1, Width - 3, Height - 3);
        using var path = Maison.Round(bounds, CornerRadius);
        using var brush = new SolidBrush(fill);
        g.FillPath(brush, path);

        if (Selected)
        {
            using var rail = new SolidBrush(Ui.Gold);
            g.FillRectangle(rail, 3, 10, 3, Height - 20);
        }

        if (Badge > 0)
        {
            int size = 18;
            var badge = new Rectangle(Width - size - 8, 6, size, size);
            using var gold = new SolidBrush(Ui.Gold);
            g.FillEllipse(gold, badge);
            TextRenderer.DrawText(
                g,
                Badge > 9 ? "9+" : Badge.ToString(),
                Maison.Sans(7F, FontStyle.Bold),
                badge,
                Ui.Burgundy,
                TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
        }

        int textX = Math.Max(14, Padding.Left);
        if (!string.IsNullOrEmpty(Glyph))
        {
            using var icons = Maison.Icon(13F);
            using var gold = new SolidBrush(Selected || hover ? Ui.Gold : Color.FromArgb(210, Ui.Ivory));
            g.DrawString(Glyph, icons, gold, 16, (Height - 18) / 2f);
            textX = 46;
        }

        using var textBrush = new SolidBrush(ForeColor);
        if (Tracked)
        {
            SizeF measured = g.MeasureString(Text, Font);
            float start = TextAlign is ContentAlignment.MiddleLeft
                ? textX
                : Math.Max(12, (Width - measured.Width - Text.Length * Font.Size * 0.12f) / 2f);
            Maison.DrawTracked(g, Text, Font, textBrush, start, (Height - Font.Height) / 2f - 1, 0.14f);
            return;
        }

        Rectangle textBounds = ClientRectangle;
        TextFormatFlags flags = TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis | TextFormatFlags.NoPadding;
        if (TextAlign is ContentAlignment.MiddleLeft or ContentAlignment.TopLeft or ContentAlignment.BottomLeft)
        {
            flags |= TextFormatFlags.Left;
            textBounds.X += textX;
            textBounds.Width -= textX + 8;
        }
        else
        {
            flags |= TextFormatFlags.HorizontalCenter;
        }

        TextRenderer.DrawText(g, Text, Font, textBounds, ForeColor, flags);
    }
}

internal sealed class LuxuryTabControl : TabControl
{
    public LuxuryTabControl()
    {
        DrawMode = TabDrawMode.OwnerDrawFixed;
        SizeMode = TabSizeMode.Fixed;
        ItemSize = new Size(176, 40);
        Padding = new Point(16, 10);
        Font = Maison.Sans(8.5F);
        BackColor = Ui.Cream;
    }

    protected override void OnDrawItem(DrawItemEventArgs e)
    {
        Graphics g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        Rectangle bounds = e.Bounds;
        using var bg = new SolidBrush(Ui.Cream);
        g.FillRectangle(bg, bounds);

        bool selected = e.Index == SelectedIndex;
        TextRenderer.DrawText(
            g,
            TabPages[e.Index].Text.ToUpperInvariant(),
            Maison.Sans(8.2F, selected ? FontStyle.Bold : FontStyle.Regular),
            bounds,
            selected ? Ui.Ink : Ui.Mute,
            TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);

        if (selected)
        {
            using var gold = new Pen(Ui.Gold, 2f);
            g.DrawLine(gold, bounds.X + 16, bounds.Bottom - 3, bounds.Right - 16, bounds.Bottom - 3);
        }
    }
}

internal sealed class LuxuryTextBox : TextBox
{
    public LuxuryTextBox()
    {
        BorderStyle = BorderStyle.None;
        BackColor = Color.FromArgb(252, 249, 244);
        ForeColor = Ui.Ink;
        Font = Maison.Sans(10.5F);
        Height = 28;
    }

    protected override void OnGotFocus(EventArgs e)
    {
        base.OnGotFocus(e);
        Invalidate();
        Parent?.Invalidate();
    }

    protected override void OnLostFocus(EventArgs e)
    {
        base.OnLostFocus(e);
        Invalidate();
        Parent?.Invalidate();
    }

    protected override void WndProc(ref Message m)
    {
        base.WndProc(ref m);
        if (m.Msg != 0x000F)
        {
            return;
        }

        using var g = Graphics.FromHwnd(Handle);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        using var pen = new Pen(Focused ? Ui.Gold : Color.FromArgb(55, Ui.Ink), Focused ? 1.6f : 1f);
        g.DrawLine(pen, 0, Height - 1, Width, Height - 1);
    }
}

internal sealed class ShadowCard : Panel
{
    public int CornerRadius { get; set; } = 14;

    public ShadowCard()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw, true);
        BackColor = Color.Transparent;
        Padding = new Padding(16, 14, 22, 20);
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.Clear(Parent?.BackColor ?? Ui.Cream);

        Rectangle face = new(0, 0, Math.Max(8, Width - 8), Math.Max(8, Height - 8));
        Rectangle shadow = new(5, 6, face.Width, face.Height);
        using (var path = Maison.Round(shadow, CornerRadius))
        using (var brush = new SolidBrush(Color.FromArgb(24, 33, 25, 22)))
        {
            g.FillPath(brush, path);
        }

        using (var path = Maison.Round(face, CornerRadius))
        using (var brush = new SolidBrush(Color.FromArgb(252, 249, 244)))
        {
            g.FillPath(brush, path);
        }

        using (var path = Maison.Round(face, CornerRadius))
        using (var pen = new Pen(Color.FromArgb(28, Ui.Gold), 1f))
        {
            g.DrawPath(pen, path);
        }
    }
}

internal sealed class SidebarBrand : Panel
{
    public SidebarBrand()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw, true);
        Dock = DockStyle.Top;
        Height = 118;
        BackColor = Ui.Burgundy;
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.Clear(Ui.Burgundy);

        using var ivory = new SolidBrush(Ui.Cream);
        using var gold = new SolidBrush(Ui.Gold);
        using var logo = Maison.Display(22F);
        using var small = Maison.Sans(7.5F);
        Maison.DrawTracked(g, "NİLÜFER", logo, ivory, 16, 30, 0.06f);
        using var rule = new Pen(Ui.Gold, 1.2f);
        g.DrawLine(rule, 16, 68, 124, 68);
        Maison.DrawTracked(g, "STAFF ATELIER", small, gold, 16, 80, 0.16f);
    }
}

internal static class Chrome
{
    public static void Apply(Form form)
    {
        try
        {
            form.Mica(Theme.Dark, Target.TitleBar);
        }
        catch (Exception)
        {
            // Windows 10 and older hosts keep the standard title bar.
        }
    }
}
