# Local Setup (XAMPP)

## Requirements

- PHP 8.3+ (project tested with PHP 8.5)
- Composer
- XAMPP MySQL on `127.0.0.1:3306`
- Node 20+ for the cinematic storefront

## Database

1. Open phpMyAdmin: http://localhost/phpmyadmin
2. Create database: `nilufer_store`
3. Optionally create test database: `nilufer_store_test`

## Environment

Copy `.env.example` to `.env` if needed. Ensure:

```env
APP_NAME="NİLÜFER"
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=nilufer_store
DB_USERNAME=root
DB_PASSWORD=

DEFAULT_CURRENCY=USD
DEFAULT_LOCALE=en
SUPPORTED_LOCALES=en,ar
ALLOW_NEGATIVE_STOCK=false
```

**Note:** If your `.env` still points to SQLite, update `DB_CONNECTION=mysql` before migrating.

## Install & Migrate

```bash
cd C:\xampp\htdocs\Nilufer\Nilufer-back
composer install --no-dev
php artisan migrate
php artisan db:seed
php artisan db:seed --class=StorefrontContentSeeder
php artisan storage:link
php artisan nilufer:create-owner
php artisan serve --host=127.0.0.1 --port=8000
```

Queue worker (order emails when `QUEUE_CONNECTION=database`):

```bash
php artisan queue:work
```

Local mail stays on `MAIL_MAILER=log` until you set SMTP/Resend. See [production.md](production.md).

## Storefront

```bash
cd C:\xampp\htdocs\Nilufer\Nilufer-website
npm install
npm run dev
```

Vite on **5173** proxies `/api` and `/sanctum` to Laravel on **8000**.

## Desktop admin

```bash
cd C:\xampp\htdocs\Nilufer\Nilufer-system
dotnet run --project Nilufer.System.Desktop
```

`Api:BaseUrl` in `appsettings.json` must match Laravel (`http://127.0.0.1:8000/api/v1`).

## Verify

```bash
curl http://localhost:8000/api/v1/ping
```

Expected:

```json
{"status":"ok","application":"NILUFER API","version":"v1","database":"ok"}
```

## Dev Dependencies Blocker

If `composer install` (with dev packages) times out on GitHub downloads (e.g. `laravel/pint`), production install works:

```bash
composer install --no-dev
```

Tests require dev dependencies (`phpunit`). Retry when network is stable:

```bash
composer install
php artisan test
```
