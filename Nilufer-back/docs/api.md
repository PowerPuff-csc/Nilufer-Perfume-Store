# API Reference (v1)

Base URL: `http://localhost:8000/api/v1`

Live storefront: **Nilufer-website** (Vite proxies `/api` and `/sanctum` in development).

## Health

| Method | Path | Auth |
|--------|------|------|
| GET | `/ping` | None — `{ "status": "ok" }` only |
| GET | `/sitemap.xml` | None (also at site origin `/sitemap.xml` via Laravel) |

## Public Catalogue

| Method | Path | Notes |
|--------|------|-------|
| GET | `/categories` | Active categories with translations |
| GET | `/collections` | Active collections |
| GET | `/products` | Paginated; filters: category, collection, price_min, price_max, featured, sort |
| GET | `/products/featured` | Featured active products |
| GET | `/products/{slug}` | Product detail |
| GET | `/search?q=` | Products + viral shop perfumes |
| GET | `/viral-perfumes` | Shop gallery (available items) |
| GET | `/viral-perfumes/{slug}` | Viral perfume detail |
| GET | `/settings/public` | Store settings, `payments`, `lebanon_regions` |

Header: `X-Locale: en|ar` (fallback: `en`)

Public product JSON never includes cost, supplier, or profit.

## Customer Auth (Session)

| Method | Path |
|--------|------|
| POST | `/auth/register` |
| POST | `/auth/login` |
| POST | `/auth/logout` |
| GET | `/auth/me` |
| POST | `/auth/forgot-password` |
| POST | `/auth/reset-password` |

Rate limits: login 5/min, register 3/min, password reset 3/min per IP.

## Customer Account

Requires session auth (`auth:sanctum` + cookies) unless noted.

| Method | Path | Auth |
|--------|------|------|
| CRUD | `/account/addresses` | Session |
| PATCH | `/account/profile` | Session |
| PATCH | `/account/password` | Session (throttled) |
| GET/POST/DELETE | `/wishlist` | Session |
| GET/POST/PATCH/DELETE | `/cart` | Optional session |
| POST | `/checkout/quote` | Optional (throttled) |
| POST | `/orders` | Optional (throttled) |
| GET | `/account/orders` | Session |
| GET | `/account/orders/{publicId}` | Session |
| GET | `/account/orders/{publicId}/invoice` | Session |
| POST | `/track-order` | None (throttled) |
| POST | `/contact` | None (throttled) |
| POST | `/scent-quiz` | None (throttled) |
| POST | `/custom-fragrances` | None (throttled) |

Guest checkout: send `shipping` plus `items[]` if the session cart is empty.

## Payments

Checkout is cash on delivery only. Staff record collection in Nilufer-system.

There are no public payment webhook routes.

## Admin Auth (Bearer Token)

| Method | Path |
|--------|------|
| POST | `/admin/auth/login` |
| POST | `/admin/auth/logout` |
| POST | `/admin/auth/logout-all` |
| GET | `/admin/auth/me` |

Login response includes `token` (plain text, shown once). Tokens expire after 7 days.

## Admin Resources

All under `/admin/*`, protected by `auth:sanctum`, `active`, `staff`, and permission middleware.

Resources: users, roles, categories, collections, products, viral-perfumes, inventory-items, warehouses, stock-transactions, suppliers, purchase-orders, purchase-receipts, recipes, production-batches, orders, payments, refunds, expense-categories, expenses, audit-logs, settings, reports, contact-messages, scent-quiz-submissions, custom-fragrances.

Order list filters: `source`, `status`, `payment_status`, `unpaid_cod=1`, `search`.

Product images: `POST /admin/products/{slug}/images` with multipart `file` or JSON `url`.

## Reports

| GET | `/admin/reports/sales` |
| GET | `/admin/reports/purchases` |
| GET | `/admin/reports/expenses` |
| GET | `/admin/reports/gross-profit` |
| GET | `/admin/reports/net-profit` |
| GET | `/admin/reports/inventory-valuation` |
| GET | `/admin/reports/low-stock` |
| GET | `/admin/reports/stock-movements` |

Query params: `date_from`, `date_to`, `source`, `warehouse`, etc.
