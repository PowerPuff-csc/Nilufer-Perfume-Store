using System.Drawing.Drawing2D;

namespace Nilufer.System.Desktop.Infrastructure;

internal sealed class CinemaBrandPanel : Panel
{
    private static Image? hero;

    public CinemaBrandPanel()
    {
        DoubleBuffered = true;
        ResizeRedraw = true;
        Dock = DockStyle.Left;
        BackColor = Ui.Burgundy;
        hero ??= LoadHero();
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
        g.Clear(Ui.Burgundy);

        if (hero is not null)
        {
            DrawCover(g, hero, ClientRectangle);
        }

        using var shade = new LinearGradientBrush(
            ClientRectangle,
            Color.FromArgb(210, 12, 7, 6),
            Color.FromArgb(70, 12, 7, 6),
            LinearGradientMode.Horizontal);
        g.FillRectangle(shade, ClientRectangle);

        using var bloom = new GraphicsPath();
        bloom.AddEllipse((int)(Width * 0.35), (int)(Height * -0.1), (int)(Width * 0.9), (int)(Height * 0.7));
        using var rose = new PathGradientBrush(bloom)
        {
            CenterColor = Color.FromArgb(55, 140, 52, 70),
            SurroundColors = [Color.FromArgb(0, 12, 7, 6)]
        };
        g.FillPath(rose, bloom);

        using var ivory = new SolidBrush(Ui.Cream);
        using var gold = new SolidBrush(Ui.Gold);
        using var mute = new SolidBrush(Color.FromArgb(230, 230, 199, 177));
        using var italic = Ui.Serif(18F, FontStyle.Italic);
        using var logo = Ui.Display(36F);
        using var small = Maison.Sans(8.5F);

        float x = Math.Max(36, Width * 0.08f);
        float y = Height * 0.18f;
        Maison.DrawTracked(g, "NİLÜFER", logo, ivory, x, y, 0.18f);
        y += 56;
        using var rule = new Pen(Ui.Gold, 1.2f);
        g.DrawLine(rule, x, y, x + 72, y);
        y += 22;
        Maison.DrawTracked(g, "LEBANESE FRAGRANCE HOUSE", small, gold, x, y, 0.22f);
        y += 42;
        g.DrawString("Private staff atelier.\nSales, stock, production\nand the catalogue, in one\ncomposed workspace.", italic, mute, new RectangleF(x, y, Math.Max(180, Width - x - 40), 180));

        Maison.DrawTracked(g, "NİLÜFER  ·  BEIRUT  ·  2026", small, mute, x, Height - 48, 0.16f);
    }

    private static void DrawCover(Graphics g, Image image, Rectangle bounds)
    {
        float scale = Math.Max((float)bounds.Width / image.Width, (float)bounds.Height / image.Height);
        int w = (int)(image.Width * scale);
        int h = (int)(image.Height * scale);
        int x = bounds.X + (bounds.Width - w) / 2;
        int y = bounds.Y + (bounds.Height - h) / 2;
        g.DrawImage(image, x, y, w, h);
    }

    private static Image? LoadHero()
    {
        string path = Path.Combine(AppContext.BaseDirectory, "Assets", "nilufer-hero.png");
        if (!File.Exists(path))
        {
            return null;
        }

        using var stream = File.OpenRead(path);
        using var raw = Image.FromStream(stream);
        return new Bitmap(raw);
    }
}

internal sealed class LinedField : Panel
{
    private bool focused;

    public TextBox Box { get; }

    public LinedField(string placeholder, bool password = false)
    {
        Height = 48;
        Dock = DockStyle.Top;
        MaximumSize = new Size(460, 48);
        Padding = new Padding(0, 8, 0, 10);
        BackColor = Ui.Cream;
        Box = new TextBox
        {
            BorderStyle = BorderStyle.None,
            Dock = DockStyle.Fill,
            Font = Maison.Sans(12F),
            BackColor = Ui.Cream,
            ForeColor = Ui.Ink,
            PlaceholderText = placeholder,
            UseSystemPasswordChar = password
        };
        Box.GotFocus += (_, _) => { focused = true; Invalidate(); };
        Box.LostFocus += (_, _) => { focused = false; Invalidate(); };
        Controls.Add(Box);
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        using var pen = new Pen(focused ? Ui.Gold : Color.FromArgb(70, 33, 25, 22), focused ? 1.6f : 1f);
        int y = Height - 3;
        e.Graphics.DrawLine(pen, 0, y, Width, y);
    }
}
