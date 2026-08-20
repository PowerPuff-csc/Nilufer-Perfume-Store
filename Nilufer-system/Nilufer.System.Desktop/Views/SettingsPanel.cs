using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

public sealed class SettingsPanel : UserControl, IAsyncLoadable
{
    private readonly TabControl tabs = Ui.Tabs();
    private readonly DataGridView usersGrid = Ui.Grid();
    private readonly DataGridView rolesGrid = Ui.Grid();
    private readonly DataGridView warehousesGrid = Ui.Grid();
    private readonly DataGridView categoriesGrid = Ui.Grid();
    private readonly DataGridView settingsGrid = Ui.Grid();
    private readonly DataGridView auditGrid = Ui.Grid();
    private readonly DataGridView currenciesGrid = Ui.Grid();
    private readonly Label status = Ui.Hint("Administration");
    private List<UserRecord> users = [];
    private List<RoleRecord> roles = [];
    private List<WarehouseOption> warehouses = [];

    public SettingsPanel()
    {
        Dock = DockStyle.Fill;
        BackColor = Ui.Cream;
        AddTab("Users", usersGrid);
        AddTab("Roles", rolesGrid);
        AddTab("Warehouses", warehousesGrid);
        AddTab("Expense categories", categoriesGrid);
        AddTab("Site settings", settingsGrid);
        settingsGrid.ReadOnly = false;
        AddTab("Currencies", currenciesGrid);
        AddTab("Audit log", auditGrid);

        var toolbar = Ui.Toolbar();
        var addUser = Ui.Primary("+ User");
        addUser.Click += async (_, _) => { using var form = new UserDialog(); if (form.ShowDialog(this) == DialogResult.OK) await LoadAsync(); };
        var toggleUser = Ui.Ghost("Activate / deactivate");
        toggleUser.Click += async (_, _) => await ToggleUserAsync();
        var editRole = Ui.Ghost("Edit role");
        editRole.Click += async (_, _) => await EditRoleAsync();
        var addWarehouse = Ui.Ghost("+ Warehouse");
        addWarehouse.Click += async (_, _) => await QuickCreateWarehouse();
        var addCategory = Ui.Ghost("+ Expense category");
        addCategory.Click += async (_, _) => await QuickCreateCategory();
        var saveSettings = Ui.Ghost("Save settings");
        saveSettings.Click += async (_, _) => await SaveSettingsAsync();
        var export = Ui.Ghost("Export CSV");
        export.Click += (_, _) =>
        {
            DataGridView grid = tabs.SelectedTab?.Controls.OfType<DataGridView>().FirstOrDefault() ?? auditGrid;
            Ui.ExportGrid(grid, tabs.SelectedTab?.Text ?? "settings");
        };
        rolesGrid.CellDoubleClick += async (_, _) => await EditRoleAsync();
        toolbar.Controls.AddRange([addUser, toggleUser, editRole, addWarehouse, addCategory, saveSettings, export]);
        Controls.Add(tabs);
        Controls.Add(toolbar);
        Controls.Add(ExpensesPanel.ModuleHeader("Settings", status));
    }

    private void AddTab(string title, DataGridView grid)
    {
        var page = new TabPage(title);
        page.Controls.Add(grid);
        tabs.TabPages.Add(page);
    }

    public async Task LoadAsync()
    {
        await Ui.Run(this, async () =>
        {
            if (SessionContext.Can("users.manage"))
            {
                users = (await ApiClient.Instance.GetAsync<ApiList<UserRecord>>("admin/users?per_page=100")).Data;
                usersGrid.DataSource = users.Select(user => new
                {
                    user.Name,
                    user.Email,
                    user.Phone,
                    user.Role,
                    Status = user.IsActive ? "Active" : "Inactive",
                    LastLogin = user.LastLoginAt
                }).ToList();
            }

            if (SessionContext.Can("roles.manage"))
            {
                roles = (await ApiClient.Instance.GetAsync<ApiList<RoleRecord>>("admin/roles?per_page=50")).Data;
                rolesGrid.DataSource = roles.Select(role => new
                {
                    role.Id,
                    role.Name,
                    role.Label,
                    Permissions = string.Join(", ", role.Permissions)
                }).ToList();
            }

            if (SessionContext.CanAny("inventory.manage", "settings.manage"))
            {
                warehouses = (await ApiClient.Instance.GetAsync<ApiList<WarehouseOption>>("admin/warehouses?per_page=100")).Data;
                warehousesGrid.DataSource = warehouses;
            }

            if (SessionContext.Can("expenses.manage"))
            {
                categoriesGrid.DataSource = (await ApiClient.Instance.GetAsync<ApiList<ExpenseCategoryOption>>("admin/expense-categories?per_page=100")).Data;
            }

            if (SessionContext.Can("settings.manage"))
            {
                settingsGrid.DataSource = (await ApiClient.Instance.GetAsync<ApiEnvelope<List<SiteSettingRecord>>>("admin/settings")).Data;
            }

            currenciesGrid.DataSource = (await ApiClient.Instance.GetAsync<ApiEnvelope<List<CurrencyOption>>>("admin/currencies")).Data;

            if (SessionContext.Can("audit.view"))
            {
                auditGrid.DataSource = (await ApiClient.Instance.GetAsync<ApiList<AuditLogRecord>>("admin/audit-logs")).Data
                    .Select(item => new { item.Id, item.Action, item.AuditableType, item.ActorUserId, item.IpAddress, item.CreatedAt })
                    .ToList();
            }

            status.Text = "Administration loaded";
        }, status);
    }

    private async Task ToggleUserAsync()
    {
        UserRecord? user = SelectedUser();
        if (user is null)
        {
            return;
        }

        bool next = !user.IsActive;
        if (!Ui.Confirm($"{(next ? "Activate" : "Deactivate")} {user.Name}?"))
        {
            return;
        }

        await ApiClient.Instance.PutAsync<object>($"admin/users/{user.Id}", new { is_active = next });
        await LoadAsync();
    }

    private async Task EditRoleAsync()
    {
        int id = Convert.ToInt32(rolesGrid.CurrentRow?.Cells["Id"].Value ?? 0);
        RoleRecord? role = roles.FirstOrDefault(item => item.Id == id);
        if (role is null)
        {
            return;
        }

        using var form = new RoleDialog(role);
        if (form.ShowDialog(this) == DialogResult.OK)
        {
            await LoadAsync();
        }
    }

    private UserRecord? SelectedUser()
    {
        string? email = usersGrid.CurrentRow?.Cells["Email"].Value?.ToString();
        return users.FirstOrDefault(item => item.Email == email);
    }

    private async Task QuickCreateWarehouse()
    {
        string? code = Ui.Prompt(this, "Warehouse code");
        string? name = Ui.Prompt(this, "Warehouse name");
        if (string.IsNullOrWhiteSpace(code) || string.IsNullOrWhiteSpace(name))
        {
            return;
        }

        await ApiClient.Instance.PostAsync("admin/warehouses", new { code, name, is_active = true });
        await LoadAsync();
    }

    private async Task QuickCreateCategory()
    {
        string? name = Ui.Prompt(this, "Expense category");
        if (string.IsNullOrWhiteSpace(name))
        {
            return;
        }

        await ApiClient.Instance.PostAsync("admin/expense-categories", new { name, is_active = true });
        await LoadAsync();
    }

    private async Task SaveSettingsAsync()
    {
        if (settingsGrid.DataSource is not List<SiteSettingRecord> rows)
        {
            return;
        }

        await ApiClient.Instance.PutAsync<object>("admin/settings", new
        {
            settings = rows.Select(row => new { key = row.Key, value = row.Value, group_name = row.GroupName })
        });
        Ui.Notice(this, "Settings saved.");
    }
}

internal sealed class UserDialog : Form
{
    private readonly TextBox name = Ui.Field(280);
    private readonly TextBox email = Ui.Field(280);
    private readonly TextBox phone = Ui.Field(280);
    private readonly TextBox password = Ui.Field(280);
    private readonly ComboBox role = Ui.Combo(280);
    private readonly CheckBox active = new() { Text = "Active", Checked = true, AutoSize = true, ForeColor = Ui.Ink };

    public UserDialog()
    {
        Text = "New staff user";
        Ui.StyleDialog(this, 420, 520);
        password.UseSystemPasswordChar = true;
        var save = Ui.Primary("Create", 140, 36);
        save.Click += async (_, _) => await SaveAsync();
        var layout = new FlowLayoutPanel
        {
            Dock = DockStyle.Fill,
            Padding = new Padding(28, 20, 28, 12),
            FlowDirection = FlowDirection.TopDown,
            WrapContents = false,
            AutoScroll = true
        };
        layout.Controls.AddRange([
            Ui.Hint("Name"), name,
            Ui.Hint("Email"), email,
            Ui.Hint("Phone"), phone,
            Ui.Hint("Password"), password,
            Ui.Hint("Role"), role,
            active
        ]);
        Controls.Add(layout);
        Controls.Add(Ui.DialogFooter(save));
        Shown += async (_, _) =>
        {
            var roles = (await ApiClient.Instance.GetAsync<ApiList<RoleRecord>>("admin/roles?per_page=50")).Data;
            role.DataSource = roles;
        };
    }

    private async Task SaveAsync()
    {
        if (role.SelectedItem is not RoleRecord selected)
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PostAsync("admin/users", new
            {
                name = name.Text,
                email = email.Text,
                phone = phone.Text,
                password = password.Text,
                role_id = selected.Id,
                is_active = active.Checked
            });
            DialogResult = DialogResult.OK;
        });
    }
}

internal sealed class RoleDialog : Form
{
    private readonly RoleRecord role;
    private readonly CheckedListBox list = new() { Dock = DockStyle.Fill, CheckOnClick = true };
    private List<PermissionRecord> permissions = [];

    public RoleDialog(RoleRecord role)
    {
        this.role = role;
        Text = $"Permissions — {role.Label}";
        Size = new Size(480, 560);
        StartPosition = FormStartPosition.CenterParent;
        BackColor = Ui.Cream;
        var save = Ui.Primary("Save", 140, 36);
        save.Click += async (_, _) => await SaveAsync();
        Controls.Add(list);
        Controls.Add(Ui.DialogFooter(save));
        Shown += async (_, _) => await LoadAsync();
    }

    private async Task LoadAsync()
    {
        permissions = (await ApiClient.Instance.GetAsync<ApiEnvelope<List<PermissionRecord>>>("admin/permissions")).Data ?? [];
        list.Items.Clear();
        foreach (PermissionRecord permission in permissions)
        {
            list.Items.Add($"{permission.GroupName}: {permission.Label}", role.Permissions.Contains(permission.Name));
        }
    }

    private async Task SaveAsync()
    {
        var ids = new List<int>();
        for (int index = 0; index < list.Items.Count; index++)
        {
            if (list.GetItemChecked(index))
            {
                ids.Add(permissions[index].Id);
            }
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PutAsync<object>($"admin/roles/{role.Id}", new { permission_ids = ids });
            DialogResult = DialogResult.OK;
        });
    }
}
