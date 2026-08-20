# NİLÜFER

Lebanese fragrance house. Submit **only** these three apps:

| App | Folder | Role |
|---|---|---|
| Customer site | `Nilufer-website` | Vite + React storefront (port **5173**) |
| API | `Nilufer-back` | Laravel 13 + MySQL (port **8000**) |
| Staff admin | `Nilufer-system` | .NET 8 WinForms ERP |

Catalogue, prices, and orders are managed in **Nilufer-system**, not by editing the React site.

Jury walkthrough: [DEMO.md](DEMO.md).

## Run for the presentation

1. Start **XAMPP MySQL**.
2. Three terminals:

```bash
cd C:\xampp\htdocs\Nilufer\Nilufer-back
php artisan serve --host=127.0.0.1 --port=8000

cd C:\xampp\htdocs\Nilufer\Nilufer-website
npm run dev

cd C:\xampp\htdocs\Nilufer\Nilufer-system\Nilufer.System.Desktop
dotnet run
```

Open http://localhost:5173

First-time machine (once):

```bash
cd C:\xampp\htdocs\Nilufer\Nilufer-back
composer install
php artisan migrate
php artisan db:seed
php artisan storage:link
php artisan nilufer:create-owner

cd C:\xampp\htdocs\Nilufer\Nilufer-website
npm install
```

Details: [Nilufer-back/docs/local-setup.md](Nilufer-back/docs/local-setup.md) and [Nilufer-back/docs/production.md](Nilufer-back/docs/production.md).

## What to zip

From this folder:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\pack-submission.ps1
```

That zip **excludes** `node_modules`, `vendor`, `.env`, and leftover prototype folders. Do not submit those prototypes.

## Payment note

Cash on delivery is the live checkout path. Stripe and Whish are implemented behind env keys and are optional.
