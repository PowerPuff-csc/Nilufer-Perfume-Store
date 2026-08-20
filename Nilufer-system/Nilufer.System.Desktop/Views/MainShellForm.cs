using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

public sealed class MainShellForm : Form
{
    private readonly Panel content = new() { Dock = DockStyle.Fill, BackColor = Ui.Cream, AutoScroll = false };
    private readonly Dictionary<string, Button> navButtons = [];
    private bool promptingLogin;
    private int lastPending = -1;
    private readonly global::System.Windows.Forms.Timer orderWatch = new() { Interval = 40000 };

    public MainShellForm()
    {
        Text = "NİLÜFER Business System";
        StartPosition = FormStartPosition.CenterScreen;
        Ui.FitWindow(this, 900, 580);
        Size = new Size(1280, 800);
        WindowState = FormWindowState.Maximized;
        BackColor = Ui.Cream;
        Font = Maison.Sans(10F);
        DoubleBuffered = true;
        Chrome.Apply(this);
        BuildChrome();
        orderWatch.Tick += async (_, _) => await WatchOrdersAsync();
        Shown += async (_, _) =>
        {
            await ShowModule("Dashboard");
            orderWatch.Start();
            await WatchOrdersAsync();
        };
        ApiClient.Instance.Unauthorized += () =>
        {
            if (IsHandleCreated)
            {
                BeginInvoke(PromptRelogin);
            }
        };
    }

    private void BuildChrome()
    {
        var sidebar = new Panel
        {
            Dock = DockStyle.Left,
            Width = 248,
            BackColor = Ui.Burgundy,
            Padding = new Padding(10, 8, 10, 14)
        };
        sidebar.Paint += (_, e) =>
        {
            using var gold = new Pen(Color.FromArgb(70, Ui.Gold), 1f);
            e.Graphics.DrawLine(gold, sidebar.Width - 1, 0, sidebar.Width - 1, sidebar.Height);
        };

        var brand = new SidebarBrand();

        var signOut = Ui.Ghost("Sign out", 220, 38);
        signOut.Dock = DockStyle.Bottom;
        signOut.ForeColor = Ui.Cream;
        signOut.BackColor = Color.FromArgb(20, 14, 12);
        signOut.Tracked = false;
        signOut.Click += async (_, _) =>
        {
            await ApiClient.Instance.LogoutAsync();
            Close();
        };

        var nav = new FlowLayoutPanel
        {
            Dock = DockStyle.Fill,
            FlowDirection = FlowDirection.TopDown,
            WrapContents = false,
            AutoScroll = true,
            BackColor = Ui.Burgundy,
            Padding = new Padding(4, 8, 4, 8)
        };

        (string Key, string Permission, string Glyph)[] items =
        [
            ("Dashboard", "reports.view", "\uE80F"),
            ("Sales and orders", "sales.view", "\uE7BF"),
            ("Website", "leads.view", "\uE774"),
            ("Purchases", "purchases.view", "\uE8B7"),
            ("Production", "production.view", "\uEA30"),
            ("Expenses", "expenses.view", "\uE8C7"),
            ("Inventory", "inventory.view", "\uE81E"),
            ("Catalogue", "catalogue.view", "\uE8F1"),
            ("Reports", "reports.view", "\uE9D2"),
            ("Settings", "settings.view", "\uE713")
        ];

        foreach ((string key, string permission, string glyph) in items)
        {
            if (key != "Dashboard" && key != "Settings" && key != "Website" && !SessionContext.Can(permission) && !SessionContext.Can(permission.Replace(".view", ".manage")))
            {
                continue;
            }

            if (key == "Website" && !SessionContext.CanAny("leads.view", "leads.manage", "sales.view", "sales.manage", "catalogue.manage"))
            {
                continue;
            }

            if (key == "Settings" && !SessionContext.CanAny("settings.view", "settings.manage", "users.manage", "roles.manage", "audit.view"))
            {
                continue;
            }

            var button = Ui.Nav(key, glyph);
            button.FlatAppearance.MouseOverBackColor = Ui.BurgundyHover;
            string captured = key;
            button.Click += async (_, _) => await ShowModule(captured);
            navButtons[key] = button;
            nav.Controls.Add(button);
        }

        sidebar.Controls.Add(nav);
        sidebar.Controls.Add(signOut);
        sidebar.Controls.Add(brand);

        var contentHost = new Panel
        {
            Dock = DockStyle.Fill,
            BackColor = Ui.Cream,
            Padding = new Padding(12, 8, 16, 14)
        };
        content.Dock = DockStyle.Fill;
        contentHost.Controls.Add(content);

        Controls.Add(contentHost);
        Controls.Add(sidebar);

        Resize += (_, _) =>
        {
            sidebar.Width = ClientSize.Width < 980 ? 208 : 248;
            foreach (Button button in navButtons.Values)
            {
                button.Width = Math.Max(160, sidebar.ClientSize.Width - 32);
            }
        };
    }

    private async Task ShowModule(string key)
    {
        foreach ((string name, Button button) in navButtons)
        {
            bool active = name == key;
            if (button is LuxuryButton luxury)
            {
                luxury.Selected = active;
                luxury.ForeColor = active ? Ui.Cream : Ui.Ivory;
                luxury.Invalidate();
            }
            else
            {
                button.BackColor = active ? Ui.Rose : Ui.Burgundy;
                button.ForeColor = active ? Color.White : Ui.Ivory;
            }
        }

        Control view = key switch
        {
            "Sales and orders" => new SalesPanel(),
            "Website" => new WebsitePanel(),
            "Purchases" => new PurchasesPanel(),
            "Production" => new ProductionPanel(),
            "Expenses" => new ExpensesPanel(),
            "Inventory" => new InventoryPanel(),
            "Catalogue" => new CataloguePanel(),
            "Reports" => new ReportsPanel(),
            "Settings" => new SettingsPanel(),
            _ => new DashboardPanel()
        };

        content.Controls.Clear();
        view.Dock = DockStyle.Fill;
        content.Controls.Add(view);

        if (view is IAsyncLoadable loadable)
        {
            await loadable.LoadAsync();
        }
    }

    private async Task WatchOrdersAsync()
    {
        if (!SessionContext.CanAny("sales.view", "sales.manage", "reports.view"))
        {
            return;
        }

        try
        {
            var envelope = await ApiClient.Instance.GetAsync<ApiEnvelope<DashboardSnapshot>>("admin/dashboard");
            int pending = envelope.Data?.PendingOrders ?? 0;
            if (navButtons.TryGetValue("Sales and orders", out Button? sales) && sales is LuxuryButton luxury)
            {
                luxury.Badge = pending;
                luxury.Invalidate();
            }

            if (lastPending >= 0 && pending > lastPending)
            {
                Toast.Show(this, $"{pending} order(s) need attention", sound: true);
            }

            lastPending = pending;
        }
        catch (Exception)
        {
        }
    }

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        orderWatch.Stop();
        orderWatch.Dispose();
        base.OnFormClosed(e);
    }

    private void PromptRelogin()
    {
        if (promptingLogin)
        {
            return;
        }

        promptingLogin = true;
        try
        {
            using var dialog = new ReloginDialog();
            if (dialog.ShowDialog(this) != DialogResult.OK)
            {
                Close();
            }
        }
        finally
        {
            promptingLogin = false;
        }
    }
}

internal interface IAsyncLoadable
{
    Task LoadAsync();
}
