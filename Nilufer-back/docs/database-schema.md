# Database Schema

Migrations are the source of truth. Run `php artisan migrate:status` to inspect applied migrations.

## Starter Kit (pre-existing)

- `users`, `sessions`, `password_reset_tokens`
- `cache`, `jobs`
- `teams`, team invitations, two-factor, passkeys
- `personal_access_tokens` (Sanctum)

## Core Identity

| Table | Purpose |
|-------|---------|
| `roles` | customer, owner, admin, accountant, inventory_manager, sales_staff |
| `permissions` | Grouped capability flags |
| `permission_role` | Role-permission pivot |
| `customer_addresses` | Saved shipping addresses |
| `audit_logs` | Privileged action audit trail |

## Catalogue

`categories`, `category_translations`, `collections`, `collection_translations`, `products` (+ `palette` JSON), `product_translations`, `product_variants`, `product_images`, `collection_product`, `fragrance_notes`, `fragrance_note_product`

## Commerce

`carts`, `cart_items`, `wishlist_items`, `orders`, `order_addresses`, `order_items`, `order_status_histories`, `payments`, `refunds`, `refund_items`

## Inventory & Operations

`units`, `currencies`, `exchange_rates`, `warehouses`, `inventory_items`, `inventory_lots`, `stock_balances`, `stock_transactions`, `stock_transaction_lines`

## Purchases

`suppliers`, `purchase_orders`, `purchase_order_items`, `purchase_receipts`, `purchase_receipt_items`, `purchase_payments`

## Production

`recipes`, `recipe_items`, `production_batches`, `production_batch_consumptions`

## Expenses

`expense_categories`, `expenses`, `expense_attachments`

## Content

`viral_perfumes`, `contact_messages`, `site_settings`, `scent_quiz_submissions`

## Conventions

- Public identifiers: ULID `public_id` on customer-facing entities
- Money/quantity: `decimal(15,4)`
- Base currency: USD (`currencies.is_base`)
- Soft deletes: catalogue entities, suppliers, inventory items, viral perfumes

See migration files in `database/migrations/2026_08_13_*` for full column definitions.
