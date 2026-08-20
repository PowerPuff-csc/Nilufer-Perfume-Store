# Jury demo (about 8 minutes)

Keep **three terminals** open. XAMPP MySQL must be running.

| App | URL / run | What it is |
|---|---|---|
| Storefront | http://localhost:5173 | Customer site |
| API | http://127.0.0.1:8000 | Laravel |
| Desktop | `dotnet run` in `Nilufer-system/Nilufer.System.Desktop` | Staff ERP |

## Say this first

NİLÜFER is a Lebanese fragrance house with **one API** and two clients: a cinematic website for customers, and a Windows admin for stock, production, and orders.

## Click path (do not skip)

1. **Home** — house story and look.
2. **Collection** — real NİLÜFER bottles from the API. Open **Bella Donna**, add to bag.
3. **Bag → Checkout** — cash on delivery, a Lebanese phone and city, place the order. Show the success / track page.
4. **Shop** — discovery gallery of scents often asked for in Lebanon (not for sale; not affiliated). Open one bottle, use **Refine**.
5. **Find your scent** — quiz (leads land in the desktop app).
6. **Desktop admin** — sign in as owner. Open **Sales / website orders**. Point at the COD order you just placed. Mention catalogue edits here publish to the site.

## Do not demo

- Stripe or Whish live cards (keys are not required; COD is the live path).
- Arabic / RTL (English only).
- Leftover folders named `WEBSITE` or `Nilufer-front` if they still exist — they are not the project.

## If something is down

```bash
# Terminal 1 — API
cd C:\xampp\htdocs\Nilufer\Nilufer-back
php artisan serve --host=127.0.0.1 --port=8000

# Terminal 2 — site
cd C:\xampp\htdocs\Nilufer\Nilufer-website
npm run dev

# Terminal 3 — staff
cd C:\xampp\htdocs\Nilufer\Nilufer-system\Nilufer.System.Desktop
dotnet run
```

Create a staff owner if login fails:

```bash
cd C:\xampp\htdocs\Nilufer\Nilufer-back
php artisan nilufer:create-owner
```
