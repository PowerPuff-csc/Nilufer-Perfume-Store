using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

internal sealed class ViralPerfumesPanel : UserControl, IAsyncLoadable
{
    private readonly DataGridView grid = Ui.Grid();
    private readonly SearchBar search = Ui.Search();
    private readonly PageBar pager = new();
    private readonly Label status = Ui.Hint("Viral shop");
    private List<ViralPerfumeRecord> items = [];

    public ViralPerfumesPanel()
    {
        Dock = DockStyle.Fill;
        BackColor = Ui.Cream;
        var toolbar = Ui.Toolbar();
        search.PlaceholderText = "Search viral shop";
        search.Submitted += async (_, _) => { pager.Reset(); await LoadAsync(); };
        search.ArmLiveSearch(async (_, _) => { pager.Reset(); await LoadAsync(); });
        var add = Ui.Primary("+ Viral perfume", 160, 36);
        add.Click += async (_, _) => await EditAsync(null);
        var edit = Ui.Ghost("Edit", 90, 36);
        edit.Click += async (_, _) => await EditSelectedAsync();
        var delete = Ui.Ghost("Remove", 90, 36);
        delete.Click += async (_, _) => await DeleteSelectedAsync();
        pager.Changed += async () => await LoadAsync();
        grid.CellDoubleClick += async (_, _) => await EditSelectedAsync();
        toolbar.Controls.AddRange([add, edit, delete, pager, status]);
        Controls.Add(grid);
        Controls.Add(toolbar);
        Controls.Add(Ui.SearchBand(search));
    }

    public async Task LoadAsync()
    {
        await Ui.Run(this, async () =>
        {
            string query = $"admin/viral-perfumes?per_page=50&page={pager.Page}";
            if (!string.IsNullOrWhiteSpace(search.Query))
            {
                query += $"&search={Uri.EscapeDataString(search.Query)}";
            }

            var payload = await ApiClient.Instance.GetAsync<ApiList<ViralPerfumeRecord>>(query);
            items = payload.Data;
            pager.Bind(payload.Meta);
            grid.DataSource = items.Select(item => new
            {
                item.Name,
                item.Brand,
                item.Gender,
                Family = item.FragranceFamily,
                Trending = item.Trending ? "Yes" : "No",
                Featured = item.Featured ? "Yes" : "No",
                Live = item.Available ? "Yes" : "No",
                item.Slug
            }).ToList();
            status.Text = $"{payload.Meta?.Total ?? items.Count} viral perfume(s)";
        }, status);
    }

    private async Task EditSelectedAsync()
    {
        string? slug = grid.CurrentRow?.Cells["Slug"].Value?.ToString();
        ViralPerfumeRecord? perfume = items.FirstOrDefault(item => item.Slug == slug);
        await EditAsync(perfume);
    }

    private async Task EditAsync(ViralPerfumeRecord? perfume)
    {
        using var form = new ViralPerfumeDialog(perfume);
        if (form.ShowDialog(this) == DialogResult.OK)
        {
            await LoadAsync();
        }
    }

    private async Task DeleteSelectedAsync()
    {
        string? slug = grid.CurrentRow?.Cells["Slug"].Value?.ToString();
        if (string.IsNullOrWhiteSpace(slug) || !Ui.Confirm($"Remove {slug} from the viral shop?"))
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.DeleteAsync($"admin/viral-perfumes/{slug}");
            await LoadAsync();
        }, status);
    }
}

internal sealed class ViralPerfumeDialog : Form
{
    private readonly ViralPerfumeRecord? existing;
    private readonly TextBox name = Ui.Field(400);
    private readonly TextBox brand = Ui.Field(400);
    private readonly TextBox slug = Ui.Field(400);
    private readonly ComboBox gender = Ui.Combo(180);
    private readonly ComboBox family = Ui.Combo(180);
    private readonly TextBox topNotes = Ui.Field(400);
    private readonly TextBox heartNotes = Ui.Field(400);
    private readonly TextBox baseNotes = Ui.Field(400);
    private readonly TextBox description = new() { Multiline = true, Width = 400, Height = 80, BorderStyle = BorderStyle.FixedSingle };
    private readonly TextBox image = Ui.Field(400);
    private readonly ComboBox source = Ui.Combo(180);
    private readonly TextBox inspiredBy = Ui.Field(400);
    private readonly CheckBox trending = new() { Text = "Trending", AutoSize = true, ForeColor = Ui.Ink };
    private readonly CheckBox featured = new() { Text = "Featured", AutoSize = true, ForeColor = Ui.Ink };
    private readonly CheckBox available = new() { Text = "Visible on the shop", AutoSize = true, ForeColor = Ui.Ink };
    private readonly NumericUpDown sortOrder = Ui.Number(10000, 0);

    public ViralPerfumeDialog(ViralPerfumeRecord? existing)
    {
        this.existing = existing;
        Text = existing is null ? "New viral perfume" : $"Edit {existing.Name}";
        Ui.StyleDialog(this, 500, 820);
        gender.Items.AddRange(["men", "women", "unisex"]);
        family.DropDownStyle = ComboBoxStyle.DropDown;
        family.Items.AddRange(["floral", "vanilla", "sweet", "woody", "fresh", "amber", "fruity", "spicy", "musky", "gourmand", "tobacco"]);
        source.Items.AddRange(["third-party", "house", "inspired"]);
        name.Text = existing?.Name ?? "";
        brand.Text = existing?.Brand ?? "";
        slug.Text = existing?.Slug ?? "";
        gender.SelectedItem = existing?.Gender ?? "unisex";
        family.Text = existing?.FragranceFamily ?? "";
        topNotes.Text = string.Join(", ", existing?.TopNotes ?? []);
        heartNotes.Text = string.Join(", ", existing?.HeartNotes ?? []);
        baseNotes.Text = string.Join(", ", existing?.BaseNotes ?? []);
        description.Text = existing?.Description ?? "";
        image.Text = existing?.Image ?? "";
        source.SelectedItem = existing?.Source ?? "third-party";
        inspiredBy.Text = existing?.InspiredBy ?? "";
        trending.Checked = existing?.Trending ?? false;
        featured.Checked = existing?.Featured ?? false;
        available.Checked = existing?.Available ?? true;
        sortOrder.Value = existing?.SortOrder ?? 0;
        var save = Ui.Primary(existing is null ? "Create" : "Save", 140, 40);
        save.Click += async (_, _) => await SaveAsync();
        var layout = Ui.Stack();
        layout.Controls.AddRange([
            Ui.Hint("Name"), name,
            Ui.Hint("Brand"), brand,
            Ui.Hint("Slug"), slug,
            Ui.Hint("Gender"), gender,
            Ui.Hint("Fragrance family"), family,
            Ui.Hint("Top notes (comma separated)"), topNotes,
            Ui.Hint("Heart notes"), heartNotes,
            Ui.Hint("Base notes"), baseNotes,
            Ui.Hint("Description"), description,
            Ui.Hint("Image path or URL"), image,
            Ui.Hint("Source"), source,
            Ui.Hint("Inspired by"), inspiredBy,
            trending, featured, available,
            Ui.Hint("Sort order"), sortOrder
        ]);
        Controls.Add(layout);
        Controls.Add(Ui.DialogFooter(save));
    }

    private async Task SaveAsync()
    {
        if (string.IsNullOrWhiteSpace(name.Text) || string.IsNullOrWhiteSpace(brand.Text))
        {
            Ui.Notice(this, "Name and brand are required.", warning: true);
            return;
        }

        object payload = new
        {
            name = name.Text.Trim(),
            brand = brand.Text.Trim(),
            slug = string.IsNullOrWhiteSpace(slug.Text) ? null : slug.Text.Trim(),
            gender = gender.SelectedItem?.ToString() ?? "unisex",
            fragrance_family = family.Text.Trim(),
            top_notes = topNotes.Text,
            heart_notes = heartNotes.Text,
            base_notes = baseNotes.Text,
            description = description.Text.Trim(),
            image = image.Text.Trim(),
            source = source.SelectedItem?.ToString() ?? "third-party",
            inspired_by = inspiredBy.Text.Trim(),
            trending = trending.Checked,
            featured = featured.Checked,
            available = available.Checked,
            sort_order = (int)sortOrder.Value
        };

        await Ui.Run(this, async () =>
        {
            if (existing is null)
            {
                await ApiClient.Instance.PostAsync("admin/viral-perfumes", payload);
            }
            else
            {
                await ApiClient.Instance.PutAsync<object>($"admin/viral-perfumes/{existing.Slug}", payload);
            }

            DialogResult = DialogResult.OK;
        });
    }
}
