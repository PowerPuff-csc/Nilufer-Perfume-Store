using System.Drawing.Drawing2D;
using System.Drawing.Text;

namespace Nilufer.System.Desktop.Infrastructure;

internal static class Maison
{
    private static readonly PrivateFontCollection Collection = new();
    private static readonly Dictionary<string, FontFamily> Families = [];
    private static bool loaded;

    public static void Ensure()
    {
        if (loaded)
        {
            return;
        }

        loaded = true;
        string folder = Path.Combine(AppContext.BaseDirectory, "Assets", "Fonts");
        if (!Directory.Exists(folder))
        {
            return;
        }

        foreach (string file in Directory.GetFiles(folder, "*.ttf"))
        {
            Collection.AddFontFile(file);
        }

        foreach (FontFamily family in Collection.Families)
        {
            Families[family.Name] = family;
            if (family.Name.Contains("Cormorant", StringComparison.OrdinalIgnoreCase))
            {
                Families["Cormorant Garamond"] = family;
            }

            if (family.Name.Contains("Manrope", StringComparison.OrdinalIgnoreCase))
            {
                Families["Manrope"] = family;
            }
        }
    }

    public static Font Display(float size, FontStyle style = FontStyle.Regular)
    {
        Ensure();
        if (Families.TryGetValue("Cormorant Garamond", out FontFamily? cormorant))
        {
            return new Font(cormorant, size, style, GraphicsUnit.Point);
        }

        try
        {
            return new Font("Palatino Linotype", size, style, GraphicsUnit.Point);
        }
        catch (ArgumentException)
        {
            return new Font("Georgia", size, style, GraphicsUnit.Point);
        }
    }

    public static Font Serif(float size, FontStyle style = FontStyle.Regular) => Display(size, style);

    public static Font Sans(float size, FontStyle style = FontStyle.Regular)
    {
        Ensure();
        if (Families.TryGetValue("Manrope", out FontFamily? manrope))
        {
            return new Font(manrope, size, style, GraphicsUnit.Point);
        }

        return new Font("Segoe UI", size, style, GraphicsUnit.Point);
    }

    public static Font Icon(float size)
    {
        foreach (string family in new[] { "Segoe Fluent Icons", "Segoe MDL2 Assets" })
        {
            try
            {
                return new Font(family, size, FontStyle.Regular, GraphicsUnit.Point);
            }
            catch (ArgumentException)
            {
            }
        }

        return Sans(size);
    }

    public static void DrawTracked(Graphics g, string text, Font font, Brush brush, float x, float y, float tracking)
    {
        using var format = StringFormat.GenericTypographic;
        foreach (char character in text)
        {
            if (character is ' ' or '\u00A0')
            {
                x += font.Size * 0.42f;
                continue;
            }

            string glyph = character.ToString();
            g.DrawString(glyph, font, brush, x, y, format);
            float advance = g.MeasureString(glyph, font, 0, format).Width;
            x += advance + Math.Min(font.Size * tracking, 3.2f);
        }
    }

    public static GraphicsPath Round(Rectangle bounds, int radius)
    {
        int d = Math.Max(2, radius * 2);
        var path = new GraphicsPath();
        path.AddArc(bounds.X, bounds.Y, d, d, 180, 90);
        path.AddArc(bounds.Right - d, bounds.Y, d, d, 270, 90);
        path.AddArc(bounds.Right - d, bounds.Bottom - d, d, d, 0, 90);
        path.AddArc(bounds.X, bounds.Bottom - d, d, d, 90, 90);
        path.CloseFigure();
        return path;
    }
}
