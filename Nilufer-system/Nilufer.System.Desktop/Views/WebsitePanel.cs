using System.Text.Json;
using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

public sealed class WebsitePanel : UserControl, IAsyncLoadable
{
    private readonly TabControl tabs = Ui.Tabs();
    private readonly DataGridView customersGrid = Ui.Grid();
    private readonly DataGridView messagesGrid = Ui.Grid();
    private readonly DataGridView quizGrid = Ui.Grid();
    private readonly DataGridView fragranceGrid = Ui.Grid();
    private readonly Label status = Ui.Hint("Website inbox");
    private readonly SearchBar search = Ui.Search();
    private List<UserRecord> customers = [];
    private List<ContactMessageRecord> messages = [];
    private List<QuizSubmissionRecord> quizzes = [];
    private List<CustomFragranceRecord> fragrances = [];

    public WebsitePanel()
    {
        Dock = DockStyle.Fill;
        BackColor = Ui.Cream;
        AddTab("Customers", customersGrid);
        AddTab("Contact messages", messagesGrid);
        AddTab("Scent quiz", quizGrid);
        AddTab("Custom fragrance", fragranceGrid);

        search.PlaceholderText = PlaceholderForTab();
        search.Dock = DockStyle.Fill;
        search.Submitted += async (_, _) => await ApplySearchAsync(true);
        search.Cleared += (_, _) => { };
        search.ArmLiveSearch(async (_, _) =>
        {
            if (tabs.SelectedIndex == 0)
            {
                await ApplySearchAsync(true);
            }
            else
            {
                BindFiltered();
            }
        });
        tabs.SelectedIndexChanged += (_, _) =>
        {
            search.PlaceholderText = PlaceholderForTab();
            BindFiltered();
        };

        var searchBand = new Panel
        {
            Dock = DockStyle.Top,
            Height = 68,
            Padding = new Padding(16, 8, 16, 8),
            BackColor = Ui.Cream
        };
        searchBand.Controls.Add(search);

        var toolbar = Ui.Toolbar();
        var markRead = Ui.Ghost("Mark read");
        markRead.Click += async (_, _) => await SetMessageStatus("read");
        var markReplied = Ui.Ghost("Mark replied");
        markReplied.Click += async (_, _) => await SetMessageStatus("replied");
        var archive = Ui.Ghost("Archive message");
        archive.Click += async (_, _) => await SetMessageStatus("archived");
        var openFragrance = Ui.Ghost("Open request");
        openFragrance.Click += async (_, _) => await OpenFragranceAsync();
        var export = Ui.Ghost("Export CSV");
        export.Click += (_, _) =>
        {
            DataGridView grid = tabs.SelectedTab?.Controls.OfType<DataGridView>().FirstOrDefault() ?? customersGrid;
            Ui.ExportGrid(grid, tabs.SelectedTab?.Text ?? "website");
        };
        fragranceGrid.CellDoubleClick += async (_, _) => await OpenFragranceAsync();
        messagesGrid.CellDoubleClick += (_, _) => ShowMessage();
        toolbar.Controls.AddRange([markRead, markReplied, archive, openFragrance, export]);
        Controls.Add(tabs);
        Controls.Add(toolbar);
        Controls.Add(searchBand);
        Controls.Add(ExpensesPanel.ModuleHeader("Website", status));
    }

    private void AddTab(string title, DataGridView grid)
    {
        var page = new TabPage(title) { BackColor = Ui.Cream, Padding = new Padding(0, 8, 0, 0) };
        page.Controls.Add(grid);
        tabs.TabPages.Add(page);
    }

    public async Task LoadAsync()
    {
        await Ui.Run(this, async () =>
        {
            await FetchCustomersAsync();
            await FetchInboxAsync();
            BindFiltered();
        }, status);
    }

    private async Task ApplySearchAsync(bool refreshCustomers)
    {
        await Ui.Run(this, async () =>
        {
            if (refreshCustomers)
            {
                await FetchCustomersAsync();
            }

            BindFiltered();
        }, status);
    }

    private async Task FetchCustomersAsync()
    {
        if (!SessionContext.CanAny("sales.view", "sales.manage", "users.manage"))
        {
            return;
        }

        string query = "admin/customers?per_page=100";
        if (!string.IsNullOrWhiteSpace(search.Query))
        {
            query += $"&search={Uri.EscapeDataString(search.Query)}";
        }

        customers = (await ApiClient.Instance.GetAsync<ApiList<UserRecord>>(query)).Data;
    }

    private async Task FetchInboxAsync()
    {
        if (!SessionContext.CanAny("leads.view", "leads.manage"))
        {
            return;
        }

        messages = (await ApiClient.Instance.GetAsync<ApiList<ContactMessageRecord>>("admin/contact-messages")).Data;
        quizzes = (await ApiClient.Instance.GetAsync<ApiList<QuizSubmissionRecord>>("admin/scent-quiz-submissions")).Data;
        fragrances = (await ApiClient.Instance.GetAsync<ApiList<CustomFragranceRecord>>("admin/custom-fragrances")).Data;
    }

    private void BindFiltered()
    {
        string needle = search.Query;
        customersGrid.DataSource = customers.Select(user => new
        {
            user.Name,
            user.Email,
            user.Phone,
            Orders = user.OrdersCount,
            Status = user.IsActive ? "Active" : "Inactive"
        }).ToList();

        var shownMessages = messages.Where(item => Matches(needle, item.Name, item.Email, item.Phone, item.Subject, item.Message, item.Status)).ToList();
        messagesGrid.DataSource = shownMessages.Select(item => new
        {
            item.Id,
            item.Name,
            item.Email,
            item.Subject,
            item.Status,
            item.CreatedAt
        }).ToList();

        var shownQuizzes = quizzes.Where(item => Matches(needle, item.Email, FormatAnswers(item.Answers))).ToList();
        quizGrid.DataSource = shownQuizzes.Select(item => new { item.Id, item.Email, Answers = FormatAnswers(item.Answers), item.CreatedAt }).ToList();

        var shownFragrances = fragrances.Where(item => Matches(needle, item.Name, item.Recipient, item.Email, item.Status, item.Memory)).ToList();
        fragranceGrid.DataSource = shownFragrances.Select(item => new
        {
            item.Id,
            item.Name,
            item.Recipient,
            item.Email,
            item.Intensity,
            item.Status,
            item.CreatedAt
        }).ToList();

        int visible = tabs.SelectedIndex switch
        {
            1 => shownMessages.Count,
            2 => shownQuizzes.Count,
            3 => shownFragrances.Count,
            _ => customers.Count
        };
        search.ResultHint = string.IsNullOrWhiteSpace(needle) ? $"{visible} in view" : $"{visible} found";
        status.Text = $"{customers.Count} customer(s) · {messages.Count} message(s) · {fragrances.Count} custom request(s)";
    }

    private string PlaceholderForTab() => tabs.SelectedIndex switch
    {
        1 => "Search messages by name, email or subject",
        2 => "Search scent quiz by email",
        3 => "Search custom fragrance by name, recipient or email",
        _ => "Search customers by name, email or phone"
    };

    private static bool Matches(string needle, params string?[] parts)
    {
        if (string.IsNullOrWhiteSpace(needle))
        {
            return true;
        }

        return parts.Any(part => !string.IsNullOrWhiteSpace(part) && part.Contains(needle, StringComparison.OrdinalIgnoreCase));
    }

    private void ShowMessage()
    {
        int id = Convert.ToInt32(messagesGrid.CurrentRow?.Cells["Id"].Value ?? 0);
        ContactMessageRecord? message = messages.FirstOrDefault(item => item.Id == id);
        if (message is null)
        {
            return;
        }

        MessageBox.Show($"{message.Name}\n{message.Email} {message.Phone}\n\n{message.Subject}\n\n{message.Message}", "Contact message", MessageBoxButtons.OK, MessageBoxIcon.Information);
    }

    private async Task SetMessageStatus(string nextStatus)
    {
        int id = Convert.ToInt32(messagesGrid.CurrentRow?.Cells["Id"].Value ?? 0);
        if (id == 0)
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PatchAsync($"admin/contact-messages/{id}", new { status = nextStatus });
            await FetchInboxAsync();
            BindFiltered();
        }, status);
    }

    private async Task OpenFragranceAsync()
    {
        string? id = fragranceGrid.CurrentRow?.Cells["Id"].Value?.ToString();
        CustomFragranceRecord? request = fragrances.FirstOrDefault(item => item.Id == id);
        if (request is null)
        {
            return;
        }

        using var form = new CustomFragranceDialog(request);
        if (form.ShowDialog(this) == DialogResult.OK)
        {
            await LoadAsync();
        }
    }

    private static string FormatAnswers(object? answers)
    {
        if (answers is null)
        {
            return string.Empty;
        }

        try
        {
            return JsonSerializer.Serialize(answers);
        }
        catch (Exception)
        {
            return answers.ToString() ?? string.Empty;
        }
    }
}

internal sealed class CustomFragranceDialog : Form
{
    private readonly CustomFragranceRecord request;
    private readonly ComboBox status = Ui.Combo(220);
    private readonly TextBox notes = new() { Multiline = true, Width = 420, Height = 90, BorderStyle = BorderStyle.FixedSingle };

    public CustomFragranceDialog(CustomFragranceRecord request)
    {
        this.request = request;
        Text = $"Custom fragrance: {request.Name}";
        Ui.StyleDialog(this, 500, 520);
        status.Items.AddRange(["new", "reviewed", "in_progress", "completed", "archived"]);
        status.SelectedItem = request.Status;
        notes.Text = request.AdminNotes ?? string.Empty;
        var save = Ui.Primary("Update", 140, 36);
        save.Click += async (_, _) => await SaveAsync();
        var layout = Ui.Stack();
        layout.Controls.AddRange([
            Ui.Hint($"{request.Name} for {request.Recipient} · {request.Email}"),
            Ui.Hint($"Moods: {string.Join(", ", request.Moods)}"),
            Ui.Hint($"Families: {string.Join(", ", request.Families)}"),
            Ui.Hint($"Top: {string.Join(", ", request.TopNotes)}"),
            Ui.Hint($"Heart: {string.Join(", ", request.HeartNotes)}"),
            Ui.Hint($"Base: {string.Join(", ", request.BaseNotes)}"),
            Ui.Hint($"Intensity: {request.Intensity}"),
            Ui.Hint(request.Memory ?? "No memory note"),
            Ui.Hint("Status"), status,
            Ui.Hint("Admin notes"), notes
        ]);
        Controls.Add(layout);
        Controls.Add(Ui.DialogFooter(save));
    }

    private async Task SaveAsync()
    {
        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PatchAsync($"admin/custom-fragrances/{request.Id}", new
            {
                status = status.SelectedItem?.ToString() ?? "reviewed",
                admin_notes = notes.Text
            });
            DialogResult = DialogResult.OK;
        });
    }
}
