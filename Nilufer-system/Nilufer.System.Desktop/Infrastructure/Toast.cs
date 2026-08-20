using System.Media;

namespace Nilufer.System.Desktop.Infrastructure;

internal static class Toast
{
    public static void Show(Control? host, string message, bool warning = false, bool sound = false)
    {
        Form? owner = host as Form ?? host?.FindForm();
        var toast = new Form
        {
            FormBorderStyle = FormBorderStyle.None,
            ShowInTaskbar = false,
            StartPosition = FormStartPosition.Manual,
            Size = new Size(Math.Min(460, Math.Max(280, (owner?.Width ?? 400) - 80)), 58),
            BackColor = warning ? Ui.Rose : Ui.Burgundy,
            TopMost = true
        };
        toast.Load += (_, _) =>
        {
            using var path = Maison.Round(new Rectangle(0, 0, toast.Width, toast.Height), 16);
            toast.Region = new Region(path);
        };
        var label = new Label
        {
            Text = message,
            Dock = DockStyle.Fill,
            ForeColor = Ui.Cream,
            Font = Maison.Sans(9.5F),
            TextAlign = ContentAlignment.MiddleCenter,
            Padding = new Padding(18, 0, 18, 0)
        };
        toast.Controls.Add(label);
        if (owner is { Visible: true })
        {
            toast.Location = new Point(
                owner.Left + (owner.Width - toast.Width) / 2,
                owner.Top + 72);
            toast.Show(owner);
        }
        else
        {
            toast.StartPosition = FormStartPosition.CenterScreen;
            toast.Show();
        }

        if (sound)
        {
            SystemSounds.Asterisk.Play();
        }

        var timer = new global::System.Windows.Forms.Timer { Interval = 2600 };
        timer.Tick += (_, _) =>
        {
            timer.Stop();
            timer.Dispose();
            if (!toast.IsDisposed)
            {
                toast.Close();
                toast.Dispose();
            }
        };
        timer.Start();
    }
}
