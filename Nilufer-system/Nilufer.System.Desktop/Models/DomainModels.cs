using System.Text.Json.Serialization;

namespace Nilufer.System.Desktop.Models;

public sealed class LoginRequest
{
    public string Email { get; set; } = string.Empty;

    public string Password { get; set; } = string.Empty;

    public string? Code { get; set; }
}

public sealed class AuthenticatedUser
{
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("name")]
    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string? Role { get; set; }

    public List<string> Permissions { get; set; } = [];
}

public sealed class LoginResult
{
    public bool Succeeded { get; set; }

    public string Message { get; set; } = string.Empty;

    public string? AccessToken { get; set; }

    public AuthenticatedUser? User { get; set; }
}

public sealed class DashboardSnapshot
{
    [JsonPropertyName("sales_today")]
    public decimal SalesToday { get; set; }

    [JsonPropertyName("pending_orders")]
    public int PendingOrders { get; set; }

    [JsonPropertyName("low_stock_count")]
    public int LowStockCount { get; set; }

    [JsonPropertyName("monthly_expenses")]
    public decimal MonthlyExpenses { get; set; }

    [JsonPropertyName("inventory_value")]
    public decimal InventoryValue { get; set; }

    [JsonPropertyName("net_profit")]
    public decimal NetProfit { get; set; }

    [JsonPropertyName("gross_profit")]
    public decimal GrossProfit { get; set; }

    [JsonPropertyName("low_stock_items")]
    public List<LowStockItem> LowStockItems { get; set; } = [];
}

public sealed class LowStockItem
{
    [JsonPropertyName("public_id")]
    public string? PublicId { get; set; }

    public string? Name { get; set; }

    [JsonPropertyName("minimum_stock")]
    public decimal MinimumStock { get; set; }

    public decimal Quantity { get; set; }
}

public sealed class InventoryMeta
{
    public int Total { get; set; }

    [JsonPropertyName("per_page")]
    public int PerPage { get; set; }

    [JsonPropertyName("current_page")]
    public int CurrentPage { get; set; }

    [JsonPropertyName("last_page")]
    public int LastPage { get; set; }
}

public sealed class NamedOption
{
    public object? Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string? Code { get; set; }

    [JsonPropertyName("is_active")]
    public bool IsActive { get; set; } = true;

    public override string ToString() => string.IsNullOrWhiteSpace(Code) ? Name : $"{Name} ({Code})";
}

public sealed class CategoryOption
{
    public object? Id { get; set; }

    public string Slug { get; set; } = string.Empty;

    public List<TranslationRecord> Translations { get; set; } = [];

    public string DisplayName => Translations.FirstOrDefault()?.Name ?? Slug;

    public override string ToString() => string.IsNullOrWhiteSpace(DisplayName) ? Slug : DisplayName;
}

public sealed class UnitOption
{
    public int Id { get; set; }

    public string Code { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public override string ToString() => $"{Name} ({Code})";
}

public sealed class WarehouseOption
{
    public int Id { get; set; }

    public string Code { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("is_active")]
    public bool IsActive { get; set; } = true;

    public override string ToString() => $"{Name} ({Code})";
}

public sealed class CurrencyOption
{
    public string Code { get; set; } = "USD";

    public string Name { get; set; } = "US Dollar";

    public string Symbol { get; set; } = "$";

    [JsonPropertyName("is_base")]
    public bool IsBase { get; set; }

    public override string ToString() => $"{Code} — {Name}";
}

public sealed class InventoryItemRecord
{
    public string Id { get; set; } = string.Empty;

    public string Sku { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public string Type { get; set; } = string.Empty;

    [JsonPropertyName("unit_id")]
    public int UnitId { get; set; }

    public UnitOption? Unit { get; set; }

    [JsonPropertyName("minimum_stock")]
    public decimal MinimumStock { get; set; }

    [JsonPropertyName("on_hand_quantity")]
    public decimal? OnHandQuantity { get; set; }

    [JsonPropertyName("is_active")]
    public bool IsActive { get; set; }

    [JsonPropertyName("stock_balances")]
    public List<StockBalanceRecord> StockBalances { get; set; } = [];

    public override string ToString() => $"{Sku} — {Name}";
}

public sealed class StockBalanceRecord
{
    public decimal Quantity { get; set; }

    [JsonPropertyName("average_unit_cost")]
    public decimal AverageUnitCost { get; set; }

    public WarehouseOption? Warehouse { get; set; }
}

public sealed class ExpenseCategoryOption
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("is_active")]
    public bool IsActive { get; set; }

    public override string ToString() => Name;
}

public sealed class ExpenseRecord
{
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("expense_number")]
    public string ExpenseNumber { get; set; } = string.Empty;

    public ExpenseCategoryOption? Category { get; set; }

    [JsonPropertyName("expense_date")]
    public string ExpenseDate { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    [JsonPropertyName("currency_code")]
    public string CurrencyCode { get; set; } = "USD";

    public decimal Amount { get; set; }

    [JsonPropertyName("base_amount")]
    public decimal BaseAmount { get; set; }

    [JsonPropertyName("payment_method")]
    public string PaymentMethod { get; set; } = string.Empty;

    public string? Reference { get; set; }

    public string Status { get; set; } = string.Empty;
}

public sealed class OrderRecord
{
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("order_number")]
    public string OrderNumber { get; set; } = string.Empty;

    public string Source { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    [JsonPropertyName("payment_status")]
    public string PaymentStatus { get; set; } = string.Empty;

    [JsonPropertyName("payment_method")]
    public string PaymentMethod { get; set; } = string.Empty;

    [JsonPropertyName("fulfillment_status")]
    public string FulfillmentStatus { get; set; } = string.Empty;

    [JsonPropertyName("customer_name")]
    public string CustomerName { get; set; } = string.Empty;

    [JsonPropertyName("customer_email")]
    public string? CustomerEmail { get; set; }

    [JsonPropertyName("customer_phone")]
    public string CustomerPhone { get; set; } = string.Empty;

    [JsonPropertyName("customer_notes")]
    public string? CustomerNotes { get; set; }

    [JsonPropertyName("grand_total")]
    public decimal GrandTotal { get; set; }

    [JsonPropertyName("currency_code")]
    public string CurrencyCode { get; set; } = "USD";

    [JsonPropertyName("placed_at")]
    public string? PlacedAt { get; set; }

    public List<OrderItemRecord> Items { get; set; } = [];

    public List<PaymentRecord> Payments { get; set; } = [];

    public List<RefundRecord> Refunds { get; set; } = [];

    [JsonPropertyName("status_histories")]
    public List<StatusHistoryRecord> StatusHistories { get; set; } = [];

    public List<OrderAddressRecord> Addresses { get; set; } = [];
}

public sealed class OrderAddressRecord
{
    public string? Type { get; set; }

    [JsonPropertyName("recipient_name")]
    public string? RecipientName { get; set; }

    public string? Phone { get; set; }

    public string? City { get; set; }

    public string? Area { get; set; }

    public string? Street { get; set; }

    public string? Building { get; set; }

    [JsonPropertyName("delivery_notes")]
    public string? DeliveryNotes { get; set; }

    public string Line => string.Join(", ", new[] { RecipientName, Street, Building, Area, City }.Where(value => !string.IsNullOrWhiteSpace(value)));
}

public sealed class OrderItemRecord
{
    public int Id { get; set; }

    [JsonPropertyName("product_name_snapshot")]
    public string ProductName { get; set; } = string.Empty;

    public decimal Quantity { get; set; }

    [JsonPropertyName("unit_price")]
    public decimal UnitPrice { get; set; }

    [JsonPropertyName("line_total")]
    public decimal LineTotal { get; set; }
}

public sealed class PaymentRecord
{
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("payment_number")]
    public string? PaymentNumber { get; set; }

    public string Method { get; set; } = string.Empty;

    public decimal Amount { get; set; }

    public string Status { get; set; } = string.Empty;
}

public sealed class RefundRecord
{
    public string Id { get; set; } = string.Empty;

    public decimal Amount { get; set; }

    public string Reason { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;
}

public sealed class StatusHistoryRecord
{
    [JsonPropertyName("old_status")]
    public string? OldStatus { get; set; }

    [JsonPropertyName("new_status")]
    public string NewStatus { get; set; } = string.Empty;

    public string? Note { get; set; }
}

public sealed class PurchaseOrderRecord
{
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("purchase_number")]
    public string PurchaseNumber { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    [JsonPropertyName("grand_total")]
    public decimal GrandTotal { get; set; }

    [JsonPropertyName("currency_code")]
    public string CurrencyCode { get; set; } = "USD";

    public SupplierRecord? Supplier { get; set; }

    public List<PurchaseOrderItemRecord> Items { get; set; } = [];
}

public sealed class PurchaseOrderItemRecord
{
    public int Id { get; set; }

    [JsonPropertyName("description_snapshot")]
    public string Description { get; set; } = string.Empty;

    [JsonPropertyName("ordered_quantity")]
    public decimal OrderedQuantity { get; set; }

    [JsonPropertyName("unit_cost")]
    public decimal UnitCost { get; set; }

    [JsonPropertyName("line_total")]
    public decimal LineTotal { get; set; }
}

public sealed class SupplierRecord
{
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("supplier_code")]
    public string SupplierCode { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public override string ToString() => $"{SupplierCode} — {Name}";
}

public sealed class RecipeRecord
{
    public string Id { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    public int Version { get; set; }

    [JsonPropertyName("output_quantity")]
    public decimal OutputQuantity { get; set; }

    [JsonPropertyName("product_variant")]
    public VariantRecord? ProductVariant { get; set; }

    public List<RecipeItemRecord> Items { get; set; } = [];

    public override string ToString() => ProductVariant is null
        ? $"Recipe {Id[..Math.Min(8, Id.Length)]}"
        : $"{ProductVariant.Label} v{Version}";
}

public sealed class RecipeItemRecord
{
    public int Id { get; set; }

    [JsonPropertyName("quantity_required")]
    public decimal QuantityRequired { get; set; }

    [JsonPropertyName("inventory_item")]
    public InventoryItemRecord? InventoryItem { get; set; }
}

public sealed class ProductionBatchRecord
{
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("batch_number")]
    public string BatchNumber { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    [JsonPropertyName("planned_quantity")]
    public decimal PlannedQuantity { get; set; }

    public RecipeRecord? Recipe { get; set; }
}

public sealed class ProductRecord
{
    public string Id { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    [JsonPropertyName("is_featured")]
    public bool IsFeatured { get; set; }

    public List<TranslationRecord> Translations { get; set; } = [];

    public List<VariantRecord> Variants { get; set; } = [];

    public List<ProductImageRecord> Images { get; set; } = [];

    public string DisplayName => Translations.FirstOrDefault(item => item.Locale == "en")?.Name
        ?? Translations.FirstOrDefault()?.Name
        ?? Slug;

    public string ArabicName => Translations.FirstOrDefault(item => item.Locale == "ar")?.Name ?? string.Empty;
}

public sealed class TranslationRecord
{
    public string Locale { get; set; } = "en";

    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("short_description")]
    public string? ShortDescription { get; set; }

    public string? Description { get; set; }
}

public sealed class ProductImageRecord
{
    public object? Id { get; set; }

    public string? Path { get; set; }

    public string? Url { get; set; }

    [JsonPropertyName("alt_text")]
    public string? AltText { get; set; }

    [JsonPropertyName("is_primary")]
    public bool IsPrimary { get; set; }
}

public sealed class VariantRecord
{
    public object? Id { get; set; }

    public string Sku { get; set; } = string.Empty;

    public string Label { get; set; } = string.Empty;

    public decimal Price { get; set; }

    public override string ToString() => $"{Sku} — {Label}";
}

public sealed class UserRecord
{
    public string Id { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string? Phone { get; set; }

    [JsonPropertyName("role_id")]
    public int? RoleId { get; set; }

    public string? Role { get; set; }

    [JsonPropertyName("is_active")]
    public bool IsActive { get; set; }

    [JsonPropertyName("orders_count")]
    public int OrdersCount { get; set; }

    [JsonPropertyName("last_login_at")]
    public string? LastLoginAt { get; set; }
}

public sealed class RoleRecord
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Label { get; set; } = string.Empty;

    public List<string> Permissions { get; set; } = [];

    public override string ToString() => Label;
}

public sealed class PermissionRecord
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    [JsonPropertyName("group_name")]
    public string GroupName { get; set; } = string.Empty;

    public string Label { get; set; } = string.Empty;
}

public sealed class SiteSettingRecord
{
    public string Key { get; set; } = string.Empty;

    public object? Value { get; set; }

    [JsonPropertyName("group_name")]
    public string? GroupName { get; set; }
}

public sealed class AuditLogRecord
{
    public int Id { get; set; }

    public string Action { get; set; } = string.Empty;

    [JsonPropertyName("actor_user_id")]
    public int? ActorUserId { get; set; }

    [JsonPropertyName("auditable_type")]
    public string? AuditableType { get; set; }

    [JsonPropertyName("ip_address")]
    public string? IpAddress { get; set; }

    [JsonPropertyName("created_at")]
    public string? CreatedAt { get; set; }
}

public sealed class ContactMessageRecord
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public string? Subject { get; set; }

    public string Message { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    [JsonPropertyName("created_at")]
    public string? CreatedAt { get; set; }
}

public sealed class QuizSubmissionRecord
{
    public string Id { get; set; } = string.Empty;

    public string? Email { get; set; }

    public object? Answers { get; set; }

    [JsonPropertyName("created_at")]
    public string? CreatedAt { get; set; }
}

public sealed class CustomFragranceRecord
{
    public string Id { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public string? Recipient { get; set; }

    public string? Email { get; set; }

    public string? Intensity { get; set; }

    public string? Memory { get; set; }

    public string Status { get; set; } = "new";

    [JsonPropertyName("admin_notes")]
    public string? AdminNotes { get; set; }

    public List<string> Moods { get; set; } = [];

    public List<string> Families { get; set; } = [];

    [JsonPropertyName("top_notes")]
    public List<string> TopNotes { get; set; } = [];

    [JsonPropertyName("heart_notes")]
    public List<string> HeartNotes { get; set; } = [];

    [JsonPropertyName("base_notes")]
    public List<string> BaseNotes { get; set; } = [];

    [JsonPropertyName("created_at")]
    public string? CreatedAt { get; set; }
}

public sealed class ReportList<T>
{
    public List<T> Items { get; set; } = [];

    public List<T> Movements { get; set; } = [];
}

public sealed class StockMovementRow
{
    [JsonPropertyName("transaction_number")]
    public string? TransactionNumber { get; set; }

    public string? Type { get; set; }

    public string? Status { get; set; }

    [JsonPropertyName("transaction_date")]
    public string? TransactionDate { get; set; }
}

public sealed class IdentifiedRecord
{
    public string Id { get; set; } = string.Empty;
}

public sealed class ReportTotals
{
    [JsonPropertyName("net_sales")]
    public decimal NetSales { get; set; }

    [JsonPropertyName("order_count")]
    public int OrderCount { get; set; }

    [JsonPropertyName("purchase_total")]
    public decimal PurchaseTotal { get; set; }

    [JsonPropertyName("purchase_count")]
    public int PurchaseCount { get; set; }

    [JsonPropertyName("expense_total")]
    public decimal ExpenseTotal { get; set; }

    [JsonPropertyName("expense_count")]
    public int ExpenseCount { get; set; }

    [JsonPropertyName("cogs")]
    public decimal Cogs { get; set; }

    [JsonPropertyName("gross_profit")]
    public decimal GrossProfit { get; set; }

    [JsonPropertyName("operating_expenses")]
    public decimal OperatingExpenses { get; set; }

    [JsonPropertyName("net_profit")]
    public decimal NetProfit { get; set; }

    [JsonPropertyName("total_valuation")]
    public decimal TotalValuation { get; set; }
}

public sealed class ViralPerfumeRecord
{
    public string Id { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string Brand { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public string Gender { get; set; } = "unisex";

    [JsonPropertyName("fragrance_family")]
    public string? FragranceFamily { get; set; }

    [JsonPropertyName("top_notes")]
    public List<string> TopNotes { get; set; } = [];

    [JsonPropertyName("heart_notes")]
    public List<string> HeartNotes { get; set; } = [];

    [JsonPropertyName("base_notes")]
    public List<string> BaseNotes { get; set; } = [];

    public string? Description { get; set; }

    public string? Image { get; set; }

    public bool Trending { get; set; }

    public bool Featured { get; set; }

    public bool Available { get; set; } = true;

    public string Source { get; set; } = "third-party";

    [JsonPropertyName("inspired_by")]
    public string? InspiredBy { get; set; }

    [JsonPropertyName("sort_order")]
    public int SortOrder { get; set; }
}

