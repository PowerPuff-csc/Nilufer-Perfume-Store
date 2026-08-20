using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

public sealed class CataloguePanel : UserControl, IAsyncLoadable
{
    private readonly TabControl tabs = Ui.Tabs();
    private readonly DataGridView grid = Ui.Grid();
    private readonly Label status = Ui.Hint("Loading catalogue…");
    private readonly SearchBar search = Ui.Search();
    private readonly PageBar pager = new();
    private readonly ViralPerfumesPanel viral = new();
    private List<ProductRecord> products = [];

    public CataloguePanel()
    {
        Dock = DockStyle.Fill;
        BackColor = Ui.Cream;
        var productsPage = new Panel { Dock = DockStyle.Fill, BackColor = Ui.Cream };
        var toolbar = Ui.Toolbar();
        var add = Ui.Primary("+ Product", 140, 36);
        add.Click += async (_, _) => { using var form = new ProductDialog(); if (form.ShowDialog(this) == DialogResult.OK) await LoadAsync(); };
        var edit = Ui.Ghost("Edit product", 130, 36);
        edit.Click += async (_, _) => await EditSelectedAsync();
        var category = Ui.Ghost("+ Category", 130, 36);
        category.Click += async (_, _) => await QuickCreate("admin/categories", "Category name");
        var collection = Ui.Ghost("+ Collection", 140, 36);
        collection.Click += async (_, _) => await QuickCreate("admin/collections", "Collection name");
        search.PlaceholderText = "Search house products";
        search.Submitted += async (_, _) => { pager.Reset(); await LoadAsync(); };
        search.ArmLiveSearch(async (_, _) => { pager.Reset(); await LoadAsync(); });
        pager.Changed += async () => await LoadAsync();
        grid.CellDoubleClick += async (_, _) => await EditSelectedAsync();
        toolbar.Controls.AddRange([add, edit, category, collection, pager]);
        productsPage.Controls.Add(grid);
        productsPage.Controls.Add(toolbar);
        productsPage.Controls.Add(Ui.SearchBand(search));

        var houseTab = new TabPage("House collection") { BackColor = Ui.Cream, Padding = new Padding(0, 8, 0, 0) };
        houseTab.Controls.Add(productsPage);
        var viralTab = new TabPage("Viral shop") { BackColor = Ui.Cream, Padding = new Padding(0, 8, 0, 0) };
        viralTab.Controls.Add(viral);
        tabs.TabPages.Add(houseTab);
        tabs.TabPages.Add(viralTab);

        Controls.Add(tabs);
        Controls.Add(ExpensesPanel.ModuleHeader("Catalogue", status));
    }

    public async Task LoadAsync()
    {
        await Ui.Run(this, async () =>
        {
            string query = $"admin/products?per_page=50&page={pager.Page}";
            if (!string.IsNullOrWhiteSpace(search.Query))
            {
                query += $"&search={Uri.EscapeDataString(search.Query)}";
            }

            var payload = await ApiClient.Instance.GetAsync<ApiList<ProductRecord>>(query);
            products = payload.Data;
            pager.Bind(payload.Meta);
            grid.DataSource = products.Select(product => new
            {
                product.DisplayName,
                Arabic = product.ArabicName,
                product.Slug,
                product.Status,
                Featured = product.IsFeatured ? "Yes" : "No",
                Variants = product.Variants.Count
            }).ToList();
            status.Text = $"{payload.Meta?.Total ?? products.Count} house product(s)";
            await viral.LoadAsync();
        }, status);
    }

    private async Task EditSelectedAsync()
    {
        string? slug = grid.CurrentRow?.Cells["Slug"].Value?.ToString();
        ProductRecord? product = products.FirstOrDefault(item => item.Slug == slug);
        if (product is null)
        {
            return;
        }

        using var form = new ProductDialog(product);
        if (form.ShowDialog(this) == DialogResult.OK)
        {
            await LoadAsync();
        }
    }

    private async Task QuickCreate(string path, string prompt)
    {
        string? name = Ui.Prompt(this, prompt);
        if (string.IsNullOrWhiteSpace(name))
        {
            return;
        }

        await ApiClient.Instance.PostAsync(path, new { name, is_active = true, locale = "en" });
        await LoadAsync();
    }
}

internal sealed class ProductDialog : Form
{
    private readonly ProductRecord? existing;
    private readonly TextBox nameEn = Ui.Field(400);
    private readonly TextBox nameAr = Ui.Field(400);
    private readonly TextBox shortEn = Ui.Field(400);
    private readonly TextBox slug = Ui.Field(400);
    private readonly ComboBox category = Ui.Combo(400);
    private readonly ComboBox status = Ui.Combo(180);
    private readonly CheckBox featured = new() { Text = "Featured on website", AutoSize = true, ForeColor = Ui.Ink };
    private readonly ComboBox inventory = Ui.Combo(400);
    private readonly TextBox sku = Ui.Field(400);
    private readonly TextBox label = Ui.Field(400);
    private readonly NumericUpDown price = Ui.Number();
    private readonly TextBox imageUrl = Ui.Field(400);
    private readonly Button browseImage = Ui.Ghost("Choose photo", 140);
    private string? localImagePath;

    public ProductDialog(ProductRecord? existing = null)
    {
        this.existing = existing;
        Text = existing is null ? "New product" : $"Edit {existing.DisplayName}";
        Ui.StyleDialog(this, 500, 800);
        status.Items.AddRange(["draft", "active", "archived"]);
        status.SelectedItem = existing?.Status ?? "active";
        featured.Checked = existing?.IsFeatured ?? false;
        var save = Ui.Primary(existing is null ? "Create" : "Save", 140, 40);
        save.Click += async (_, _) => await SaveAsync();
        AcceptButton = save;

        var layout = Ui.Stack();
        layout.Controls.AddRange([
            Ui.Hint("Name (English)"), nameEn,
            Ui.Hint("Name (Arabic)"), nameAr,
            Ui.Hint("Short description"), shortEn,
            Ui.Hint("Slug (optional)"), slug,
            Ui.Hint("Category"), category,
            Ui.Hint("Website status"), status,
            featured,
            Ui.Hint("Variant SKU"), sku,
            Ui.Hint("Variant label"), label,
            Ui.Hint("Price"), price,
            Ui.Hint("Link inventory item"), inventory,
            Ui.Hint("Image URL (optional)"), imageUrl,
            browseImage
        ]);
        browseImage.Click += (_, _) =>
        {
            using var dialog = new OpenFileDialog
            {
                Filter = "Images|*.jpg;*.jpeg;*.png;*.webp;*.gif",
                Title = "Product photo"
            };
            if (dialog.ShowDialog(this) == DialogResult.OK)
            {
                localImagePath = dialog.FileName;
                imageUrl.Text = Path.GetFileName(dialog.FileName);
            }
        };

        Controls.Add(layout);
        Controls.Add(Ui.DialogFooter(save));
        Shown += async (_, _) => await LoadOptionsAsync();
    }

    private async Task LoadOptionsAsync()
    {
        category.DataSource = (await ApiClient.Instance.GetAsync<ApiList<CategoryOption>>("admin/categories?per_page=100")).Data;
        inventory.DataSource = (await ApiClient.Instance.GetAsync<ApiList<InventoryItemRecord>>("admin/inventory-items?per_page=200")).Data;

        ProductRecord? product = existing;
        if (existing is not null)
        {
            product = (await ApiClient.Instance.GetAsync<ApiEnvelope<ProductRecord>>($"admin/products/{existing.Slug}")).Data ?? existing;
        }

        if (product is null)
        {
            return;
        }

        TranslationRecord? english = product.Translations.FirstOrDefault(item => item.Locale == "en") ?? product.Translations.FirstOrDefault();
        TranslationRecord? arabic = product.Translations.FirstOrDefault(item => item.Locale == "ar");
        nameEn.Text = english?.Name ?? product.DisplayName;
        nameAr.Text = arabic?.Name ?? string.Empty;
        shortEn.Text = english?.ShortDescription ?? string.Empty;
        slug.Text = product.Slug;
        status.SelectedItem = product.Status;
        featured.Checked = product.IsFeatured;
        VariantRecord? variant = product.Variants.FirstOrDefault();
        if (variant is not null)
        {
            sku.Text = variant.Sku;
            label.Text = variant.Label;
            price.Value = variant.Price;
        }

        imageUrl.Text = product.Images.FirstOrDefault()?.Path ?? product.Images.FirstOrDefault()?.Url ?? string.Empty;
    }

    private async Task SaveAsync()
    {
        object? categoryId = (category.SelectedItem as CategoryOption)?.Id;
        if (categoryId is null || string.IsNullOrWhiteSpace(nameEn.Text))
        {
            Ui.Notice(this, "English name and category are required.", warning: true);
            return;
        }

        await Ui.Run(this, async () =>
        {
            if (existing is null)
            {
                var created = await ApiClient.Instance.PostAsync<ApiEnvelope<ProductRecord>>("admin/products", new
                {
                    name = nameEn.Text.Trim(),
                    short_description = shortEn.Text.Trim(),
                    locale = "en",
                    slug = string.IsNullOrWhiteSpace(slug.Text) ? null : slug.Text.Trim(),
                    category_id = categoryId,
                    status = status.SelectedItem?.ToString() ?? "active",
                    is_featured = featured.Checked,
                    published_at = status.SelectedItem?.ToString() == "active" ? DateTime.UtcNow.ToString("o") : null,
                    variants = new[]
                    {
                        new
                        {
                            sku = sku.Text,
                            label = label.Text,
                            price = price.Value,
                            inventory_item_id = (inventory.SelectedItem as InventoryItemRecord)?.Id
                        }
                    },
                    images = string.IsNullOrWhiteSpace(localImagePath) && !string.IsNullOrWhiteSpace(imageUrl.Text)
                        ? new object[] { new { url = imageUrl.Text.Trim(), is_primary = true } }
                        : Array.Empty<object>()
                });

                if (!string.IsNullOrWhiteSpace(nameAr.Text) && created.Data is not null)
                {
                    await ApiClient.Instance.PutAsync<object>($"admin/products/{created.Data.Slug}", new
                    {
                        name = nameAr.Text.Trim(),
                        locale = "ar"
                    });
                }

                if (created.Data is not null && !string.IsNullOrWhiteSpace(localImagePath))
                {
                    await ApiClient.Instance.UploadFileAsync($"admin/products/{created.Data.Slug}/images", localImagePath);
                }
            }
            else
            {
                await ApiClient.Instance.PutAsync<object>($"admin/products/{existing.Slug}", new
                {
                    name = nameEn.Text.Trim(),
                    short_description = shortEn.Text.Trim(),
                    locale = "en",
                    slug = string.IsNullOrWhiteSpace(slug.Text) ? null : slug.Text.Trim(),
                    category_id = categoryId,
                    status = status.SelectedItem?.ToString() ?? "active",
                    is_featured = featured.Checked,
                    variants = new[]
                    {
                        new
                        {
                            id = existing.Variants.FirstOrDefault()?.Id,
                            sku = sku.Text,
                            label = label.Text,
                            price = price.Value,
                            inventory_item_id = (inventory.SelectedItem as InventoryItemRecord)?.Id
                        }
                    }
                });

                if (!string.IsNullOrWhiteSpace(nameAr.Text))
                {
                    await ApiClient.Instance.PutAsync<object>($"admin/products/{existing.Slug}", new
                    {
                        name = nameAr.Text.Trim(),
                        locale = "ar"
                    });
                }

                if (!string.IsNullOrWhiteSpace(localImagePath))
                {
                    await ApiClient.Instance.UploadFileAsync($"admin/products/{existing.Slug}/images", localImagePath);
                }
                else if (!string.IsNullOrWhiteSpace(imageUrl.Text))
                {
                    await ApiClient.Instance.PostAsync($"admin/products/{existing.Slug}/images", new { url = imageUrl.Text.Trim(), is_primary = true });
                }
            }

            DialogResult = DialogResult.OK;
        });
    }
}
