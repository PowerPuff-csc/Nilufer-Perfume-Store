# NİLÜFER System (desktop)

WinForms staff admin for the NİLÜFER perfume business. It talks to `Nilufer-back` over Sanctum bearer tokens.

## Run locally

1. Start Laravel on port 8000:

```bash
cd C:\xampp\htdocs\Nilufer\Nilufer-back
php artisan serve --host=127.0.0.1 --port=8000
```

2. Confirm `Nilufer.System.Desktop\appsettings.json`:

```json
{ "Api": { "BaseUrl": "http://127.0.0.1:8000/api/v1/" } }
```

Or set `NILUFER_API_BASE_URL`.

3. Launch the desktop app from Visual Studio (`Nilufer.System.sln`) or:

```bash
cd C:\xampp\htdocs\Nilufer\Nilufer-system\Nilufer.System.Desktop
dotnet run
```

If something else is already bound to port 8000, stop it first or change both `php artisan serve --port=` and `appsettings.json`.

Sign in with a staff user (owner/admin). Customer accounts are rejected.

## Publish / installer-style build

```bash
dotnet publish -c Release -r win-x64 --self-contained true -o .\publish
```

Copy the `publish` folder to the staff PC and run `Nilufer.System.Desktop.exe`. Point `appsettings.json` at the live API.

## Modules

Dashboard, Sales & Orders (direct sale + website orders), Website (customers, contact, scent quiz, custom fragrance), Purchases, Production, Expenses, Inventory, Catalogue, Reports, Settings (users, roles, warehouses, currencies, audit).

Sidebar items follow the signed-in user's permissions. Website orders can be confirmed, fulfilled from a chosen warehouse, paid and refunded. Catalogue edits publish to the live storefront.
