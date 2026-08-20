# Accounting Rules

## Core Principles

1. **Historical exchange rates** — Each document stores `exchange_rate_to_base` at creation time. Changing today's rate does not alter past documents.
2. **Inventory purchases ≠ expenses** — Purchases increase inventory assets; COGS is recognized when goods are sold.
3. **No hard deletes** — Posted financial and inventory documents are voided/reversed with audit trails.
4. **Server-side totals** — Clients never supply authoritative prices, costs, discounts, or stock balances.

## Profit Formulas

| Metric | Formula |
|--------|---------|
| Net sales | Completed order totals minus discounts and refunds |
| COGS | Sum of `unit_cost_snapshot × quantity` on sold order lines, adjusted for returns |
| Gross profit | Net sales − COGS |
| Net profit | Gross profit − posted operational expenses |

Excluded: drafts, cancelled orders, voided documents.

## Stock Posting

- Source of truth: `stock_balances` + `stock_transaction_lines` ledger
- Posting uses `lockForUpdate` on balances
- Weighted average cost updated on stock-in
- Negative stock blocked unless `ALLOW_NEGATIVE_STOCK=true`
- Voiding creates a reversal transaction; posted lines are never edited

## Purchase Receiving

Posting a purchase receipt atomically:

1. Validates receipt is `draft`
2. Creates stock-in transaction lines
3. Updates balances and lot quantities
4. Marks receipt `posted`

## Production

Completing a batch atomically:

1. Consumes ingredient/bottle/packaging stock (out)
2. Adds finished perfume stock (in) with calculated unit cost
3. Rejects if insufficient materials
4. Records full audit trail

## Order Lifecycle

Website orders start as `pending`. Status transitions are recorded in `order_status_histories`. Stock reduction occurs on fulfillment/posting rules defined in order processing (not on cart add).

## Permissions

Owner bypasses checks. Staff require explicit permissions grouped by: users, roles, catalogue, sales, purchases, inventory, production, expenses, reports, settings, audit.
