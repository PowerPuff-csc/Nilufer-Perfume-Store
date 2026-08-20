using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;
using Nilufer.System.Desktop.Views;

namespace Nilufer.System.Desktop;

public partial class Form1 : Form
{
    private readonly LinedField emailField = new("name@nilufer.com");
    private readonly LinedField passwordField = new("Enter your password", password: true);
    private readonly LinedField codeField = new("Authenticator code if enabled");
    private readonly LuxuryButton signInButton = new();
    private CinemaBrandPanel? brandPanel;

    public Form1()
    {
        InitializeComponent();
        BuildLoginScreen();
        AcceptButton = signInButton;
        ApiClient.Instance.Unauthorized += OnUnauthorized;
    }

    private void OnUnauthorized()
    {
        if (InvokeRequired)
        {
            BeginInvoke(OnUnauthorized);
            return;
        }

        if (!Visible)
        {
            MessageBox.Show("Your session expired. Please sign in again.", "NİLÜFER", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
    }

    private void BuildLoginScreen()
    {
        Text = "NİLÜFER Business System";
        Ui.FitWindow(this, 920, 580);
        Size = new Size(1280, 760);
        WindowState = FormWindowState.Maximized;
        BackColor = Ui.Cream;
        Font = Maison.Sans(10F);
        Chrome.Apply(this);
        Controls.Clear();

        var announcement = new Label
        {
            Text = "COMPOSED IN BEIRUT   ·   PRIVATE STAFF ATELIER",
            Dock = DockStyle.Top,
            Height = 36,
            TextAlign = ContentAlignment.MiddleCenter,
            BackColor = Ui.Burgundy,
            ForeColor = Ui.Cream,
            Font = Maison.Sans(8F)
        };

        brandPanel = new CinemaBrandPanel { Width = 560 };

        var loginHost = new TableLayoutPanel
        {
            Dock = DockStyle.Fill,
            BackColor = Ui.Cream,
            ColumnCount = 1,
            RowCount = 3,
            Padding = new Padding(48, 24, 48, 24)
        };
        loginHost.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100F));
        loginHost.RowStyles.Add(new RowStyle(SizeType.Percent, 18F));
        loginHost.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        loginHost.RowStyles.Add(new RowStyle(SizeType.Percent, 22F));

        var card = new FlowLayoutPanel
        {
            FlowDirection = FlowDirection.TopDown,
            WrapContents = false,
            AutoSize = true,
            MaximumSize = new Size(480, 0),
            BackColor = Ui.Cream,
            Padding = new Padding(8, 0, 8, 0)
        };

        var eyebrow = new Label
        {
            Text = "STAFF ATELIER",
            AutoSize = true,
            ForeColor = Ui.Rose,
            Font = Maison.Sans(8.5F),
            Padding = new Padding(0, 0, 0, 10)
        };
        var welcome = new Label
        {
            Text = "Welcome\nback",
            AutoSize = true,
            ForeColor = Ui.Ink,
            Font = Ui.Display(42F),
            Padding = new Padding(0, 0, 0, 8)
        };
        var lead = new Label
        {
            Text = "Sign in to the NİLÜFER house: sales, inventory and the living catalogue.",
            AutoSize = true,
            MaximumSize = new Size(420, 0),
            ForeColor = Ui.Mute,
            Font = Ui.Serif(15F, FontStyle.Italic),
            Padding = new Padding(0, 0, 0, 28)
        };

        var emailLabel = FieldLabel("EMAIL ADDRESS");
        var passwordLabel = FieldLabel("PASSWORD");
        var codeLabel = FieldLabel("AUTHENTICATOR CODE");
        emailField.Width = 420;
        passwordField.Width = 420;
        codeField.Width = 420;

        signInButton.Text = "ENTER THE ATELIER";
        signInButton.Size = new Size(420, 52);
        signInButton.Margin = new Padding(0, 28, 0, 0);
        signInButton.BackColor = Ui.Burgundy;
        signInButton.ForeColor = Ui.Cream;
        signInButton.Font = Maison.Sans(8.5F, FontStyle.Bold);
        signInButton.CornerRadius = 4;
        signInButton.Tracked = true;
        signInButton.Click += SignInButton_Click;

        var footnote = new Label
        {
            Text = "Owner and staff only. Customer accounts cannot enter.",
            AutoSize = true,
            ForeColor = Color.FromArgb(150, Ui.Mute),
            Font = Maison.Sans(8.5F),
            Padding = new Padding(0, 16, 0, 0)
        };

        card.Controls.AddRange([
            eyebrow, welcome, lead,
            emailLabel, emailField,
            passwordLabel, passwordField,
            codeLabel, codeField,
            signInButton, footnote
        ]);

        loginHost.Controls.Add(new Panel { BackColor = Ui.Cream }, 0, 0);
        loginHost.Controls.Add(card, 0, 1);
        loginHost.SetCellPosition(card, new TableLayoutPanelCellPosition(0, 1));

        Controls.Add(loginHost);
        Controls.Add(brandPanel);
        Controls.Add(announcement);

        Resize += (_, _) =>
        {
            if (brandPanel is null)
            {
                return;
            }

            brandPanel.Width = ClientSize.Width < 980
                ? Math.Max(280, ClientSize.Width / 3)
                : Math.Max(420, (int)(ClientSize.Width * 0.46));
        };
    }

    private static Label FieldLabel(string text) => new()
    {
        Text = text,
        ForeColor = Ui.Rose,
        Font = Maison.Sans(8F, FontStyle.Bold),
        AutoSize = true,
        Padding = new Padding(0, 14, 0, 2)
    };

    private async void SignInButton_Click(object? sender, EventArgs e)
    {
        string email = emailField.Box.Text.Trim();
        string password = passwordField.Box.Text;

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            MessageBox.Show("Enter your email address and password.", "NİLÜFER", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return;
        }

        signInButton.Enabled = false;
        signInButton.Text = "OPENING THE ATELIER…";

        LoginResult result = await ApiClient.Instance.LoginAsync(new LoginRequest
        {
            Email = email,
            Password = password,
            Code = string.IsNullOrWhiteSpace(codeField.Box.Text) ? null : codeField.Box.Text.Trim()
        });

        signInButton.Enabled = true;
        signInButton.Text = "ENTER THE ATELIER";

        if (!result.Succeeded || result.User is null)
        {
            MessageBox.Show(result.Message, "Sign in failed", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return;
        }

        Hide();
        using var shell = new MainShellForm();
        shell.ShowDialog();
        passwordField.Box.Clear();
        codeField.Box.Clear();
        Show();
        Activate();
    }
}
