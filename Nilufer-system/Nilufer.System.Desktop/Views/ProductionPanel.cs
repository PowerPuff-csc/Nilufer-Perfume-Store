using Nilufer.System.Desktop.Infrastructure;
using Nilufer.System.Desktop.Models;
using Nilufer.System.Desktop.Services;

namespace Nilufer.System.Desktop.Views;

public sealed class ProductionPanel : UserControl, IAsyncLoadable
{
    private readonly TabControl tabs = Ui.Tabs();
    private readonly DataGridView recipesGrid = Ui.Grid();
    private readonly DataGridView batchesGrid = Ui.Grid();
    private readonly Label status = Ui.Hint("Loading production…");
    private List<RecipeRecord> recipes = [];
    private List<ProductionBatchRecord> batches = [];

    public ProductionPanel()
    {
        Dock = DockStyle.Fill;
        BackColor = Ui.Cream;
        var recipePage = new TabPage("Recipes");
        var batchPage = new TabPage("Batches");
        recipePage.Controls.Add(recipesGrid);
        batchPage.Controls.Add(batchesGrid);
        tabs.TabPages.AddRange([recipePage, batchPage]);

        var toolbar = Ui.Toolbar();
        var addRecipe = Ui.Primary("+ Recipe");
        addRecipe.Click += async (_, _) => { using var form = new RecipeDialog(); if (form.ShowDialog(this) == DialogResult.OK) await LoadAsync(); };
        var activate = Ui.Ghost("Activate recipe");
        activate.Click += async (_, _) =>
        {
            RecipeRecord? recipe = SelectedRecipe();
            if (recipe is null) return;
            await ApiClient.Instance.PostAsync($"admin/recipes/{recipe.Id}/activate");
            await LoadAsync();
        };
        var addBatch = Ui.Ghost("+ Batch");
        addBatch.Click += async (_, _) => { using var form = new BatchDialog(); if (form.ShowDialog(this) == DialogResult.OK) await LoadAsync(); };
        var complete = Ui.Ghost("Complete batch");
        complete.Click += async (_, _) =>
        {
            ProductionBatchRecord? batch = SelectedBatch();
            if (batch is null) return;
            if (!Ui.Confirm($"Complete batch {batch.BatchNumber}? This consumes materials and adds finished stock."))
            {
                return;
            }
            await Ui.Run(this, async () =>
            {
                await ApiClient.Instance.PostAsync($"admin/production-batches/{batch.Id}/complete");
                await LoadAsync();
            });
        };
        var addIngredient = Ui.Ghost("+ Ingredient");
        addIngredient.Click += async (_, _) => await AddIngredientAsync();
        toolbar.Controls.AddRange([addRecipe, activate, addIngredient, addBatch, complete]);
        Controls.Add(tabs);
        Controls.Add(toolbar);
        Controls.Add(ExpensesPanel.ModuleHeader("Production", status));
    }

    public async Task LoadAsync()
    {
        await Ui.Run(this, async () =>
        {
            recipes = (await ApiClient.Instance.GetAsync<ApiList<RecipeRecord>>("admin/recipes?per_page=100")).Data;
            batches = (await ApiClient.Instance.GetAsync<ApiList<ProductionBatchRecord>>("admin/production-batches?per_page=100")).Data;
            recipesGrid.DataSource = recipes.Select(recipe => new
            {
                recipe.Id,
                Recipe = recipe.ToString(),
                Variant = recipe.ProductVariant?.Label,
                recipe.Version,
                recipe.OutputQuantity,
                Ingredients = recipe.Items.Count,
                recipe.Status
            }).ToList();
            batchesGrid.DataSource = batches.Select(batch => new
            {
                batch.BatchNumber,
                Recipe = batch.Recipe?.ProductVariant?.Label,
                batch.PlannedQuantity,
                batch.Status
            }).ToList();
            status.Text = $"{recipes.Count} recipes · {batches.Count} batches";
        }, status);
    }

    private RecipeRecord? SelectedRecipe()
    {
        string? id = recipesGrid.CurrentRow?.Cells["Id"].Value?.ToString();
        return recipes.FirstOrDefault(item => item.Id == id);
    }

    private ProductionBatchRecord? SelectedBatch()
    {
        string? number = batchesGrid.CurrentRow?.Cells["BatchNumber"].Value?.ToString();
        return batches.FirstOrDefault(item => item.BatchNumber == number);
    }

    private async Task AddIngredientAsync()
    {
        RecipeRecord? recipe = SelectedRecipe();
        if (recipe is null)
        {
            return;
        }

        using var form = new IngredientDialog(recipe.Id);
        if (form.ShowDialog(this) == DialogResult.OK)
        {
            await LoadAsync();
        }
    }
}

internal sealed class RecipeDialog : Form
{
    private readonly ComboBox variant = Ui.Combo(300);
    private readonly ComboBox unit = Ui.Combo(180);
    private readonly ComboBox ingredient = Ui.Combo(300);
    private readonly NumericUpDown output = Ui.Number();
    private readonly NumericUpDown qty = Ui.Number();

    public RecipeDialog()
    {
        Text = "New recipe";
        Size = new Size(420, 420);
        StartPosition = FormStartPosition.CenterParent;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        BackColor = Ui.Cream;
        var save = Ui.Primary("Create");
        save.Click += async (_, _) => await SaveAsync();
        var layout = new FlowLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(24), FlowDirection = FlowDirection.TopDown };
        layout.Controls.AddRange([
            Ui.Hint("Finished variant"), variant,
            Ui.Hint("Output quantity"), output,
            Ui.Hint("Output unit"), unit,
            Ui.Hint("Ingredient"), ingredient,
            Ui.Hint("Quantity required"), qty,
            save
        ]);
        Controls.Add(layout);
        Shown += async (_, _) =>
        {
            var products = (await ApiClient.Instance.GetAsync<ApiList<ProductRecord>>("admin/products?per_page=100")).Data;
            variant.DataSource = products.SelectMany(product => product.Variants).ToList();
            unit.DataSource = (await ApiClient.Instance.GetAsync<ApiEnvelope<List<UnitOption>>>("admin/units")).Data;
            ingredient.DataSource = (await ApiClient.Instance.GetAsync<ApiList<InventoryItemRecord>>("admin/inventory-items?per_page=100")).Data;
        };
    }

    private async Task SaveAsync()
    {
        if (variant.SelectedItem is not VariantRecord selectedVariant
            || unit.SelectedItem is not UnitOption selectedUnit
            || ingredient.SelectedItem is not InventoryItemRecord selectedIngredient)
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PostAsync("admin/recipes", new
            {
                product_variant_id = selectedVariant.Id,
                output_quantity = output.Value,
                output_unit_id = selectedUnit.Id,
                items = new[]
                {
                    new { inventory_item_id = selectedIngredient.Id, quantity_required = qty.Value, wastage_percentage = 0 }
                }
            });
            DialogResult = DialogResult.OK;
        });
    }
}

internal sealed class BatchDialog : Form
{
    private readonly ComboBox recipe = Ui.Combo(300);
    private readonly ComboBox warehouse = Ui.Combo(220);
    private readonly NumericUpDown qty = Ui.Number();

    public BatchDialog()
    {
        Text = "New production batch";
        Size = new Size(400, 320);
        StartPosition = FormStartPosition.CenterParent;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        BackColor = Ui.Cream;
        var save = Ui.Primary("Create");
        save.Click += async (_, _) => await SaveAsync();
        var layout = new FlowLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(24), FlowDirection = FlowDirection.TopDown };
        layout.Controls.AddRange([Ui.Hint("Recipe"), recipe, Ui.Hint("Warehouse"), warehouse, Ui.Hint("Planned quantity"), qty, save]);
        Controls.Add(layout);
        Shown += async (_, _) =>
        {
            recipe.DataSource = (await ApiClient.Instance.GetAsync<ApiList<RecipeRecord>>("admin/recipes?per_page=100")).Data;
            warehouse.DataSource = (await ApiClient.Instance.GetAsync<ApiList<WarehouseOption>>("admin/warehouses?per_page=100")).Data;
        };
    }

    private async Task SaveAsync()
    {
        if (recipe.SelectedItem is not RecipeRecord selected || warehouse.SelectedItem is not WarehouseOption selectedWarehouse)
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PostAsync("admin/production-batches", new
            {
                recipe_id = selected.Id,
                warehouse_id = selectedWarehouse.Id,
                planned_quantity = qty.Value
            });
            DialogResult = DialogResult.OK;
        });
    }
}

internal sealed class IngredientDialog : Form
{
    private readonly string recipeId;
    private readonly ComboBox ingredient = Ui.Combo(300);
    private readonly NumericUpDown qty = Ui.Number();

    public IngredientDialog(string recipeId)
    {
        this.recipeId = recipeId;
        Text = "Add ingredient";
        Size = new Size(400, 280);
        StartPosition = FormStartPosition.CenterParent;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        BackColor = Ui.Cream;
        var save = Ui.Primary("Add");
        save.Click += async (_, _) => await SaveAsync();
        var layout = new FlowLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(24), FlowDirection = FlowDirection.TopDown };
        layout.Controls.AddRange([Ui.Hint("Ingredient"), ingredient, Ui.Hint("Quantity required"), qty, save]);
        Controls.Add(layout);
        Shown += async (_, _) =>
        {
            ingredient.DataSource = (await ApiClient.Instance.GetAsync<ApiList<InventoryItemRecord>>("admin/inventory-items?per_page=200")).Data;
        };
    }

    private async Task SaveAsync()
    {
        if (ingredient.SelectedItem is not InventoryItemRecord item)
        {
            return;
        }

        await Ui.Run(this, async () =>
        {
            await ApiClient.Instance.PostAsync($"admin/recipes/{recipeId}/items", new
            {
                inventory_item_id = item.Id,
                quantity_required = qty.Value,
                wastage_percentage = 0
            });
            DialogResult = DialogResult.OK;
        });
    }
}
