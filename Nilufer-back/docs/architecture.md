# NİLÜFER Backend Architecture

## Overview

`Nilufer-back` is the shared Laravel REST API and MySQL database for:

- **Nilufer-website** — React SPA (Sanctum cookie/session auth)
- **Nilufer-system** — .NET desktop admin app (Sanctum bearer tokens)

## Authentication Boundaries

### Customer website (React)

- Stateful Sanctum SPA authentication via `web` session guard
- CSRF via `GET /sanctum/csrf-cookie` before mutating requests
- Axios `withCredentials: true` and `X-Locale` header
- No bearer tokens returned to the SPA

### Desktop admin (.NET)

- `POST /api/v1/admin/auth/login` returns a bearer token once
- Token abilities: `admin:*`
- Staff-only; customers and inactive users are rejected
- `POST /api/v1/admin/auth/logout` revokes current token
- `POST /api/v1/admin/auth/logout-all` revokes all tokens
- Tokens expire after 7 days (`SANCTUM_TOKEN_EXPIRATION`)

## API Versioning

All public and admin routes live under `/api/v1`.

## Response Convention

```json
{ "data": {}, "message": "optional" }
```

Paginated lists include `meta` and `links`. Validation errors use Laravel's standard `message` + `errors` shape.

## Authorization

- **Owner** bypasses permission checks
- Other staff roles require explicit permissions (seeded in `RolePermissionSeeder`)
- Middleware: `auth:sanctum`, `active`, `staff`, `permission:*`, `role:*`

## Domain Services

| Service | Responsibility |
|---------|----------------|
| `InventoryService` | Stock ledger posting, weighted average cost, void reversals |
| `CartService` | Server-side cart resolution and pricing |
| `CheckoutService` | Quote and order placement with idempotency |
| `PaymentGatewayService` | COD always on; Stripe/Whish when env keys exist |
| `PurchaseReceiptService` | Receipt posting creates stock-in atomically |
| `ProductionService` | Batch completion consumes materials, outputs finished goods |
| `ExpenseService` | Expense posting with audit trail |
| `ReportService` | Gross/net profit and operational reports from posted data |
| `AuditService` | Privileged mutation logging (no secrets) |

## Security Rules

- Never expose costs, supplier prices, or profit on public endpoints
- Never hard-delete posted financial/inventory records
- Use database transactions for stock, orders, purchases, production
- Decimal fields for all money and quantities
