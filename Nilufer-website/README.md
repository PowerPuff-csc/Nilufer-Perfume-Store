# NİLÜFER cinematic storefront

Customer site for the Lebanese fragrance house. Talks to `Nilufer-back`.

```bash
cd Nilufer-website
npm install
npm run dev
```

Laravel must be running on port 8000. After pulling these changes, migrate and seed:

```bash
cd ../Nilufer-back
php artisan migrate
php artisan db:seed --class=StorefrontContentSeeder
```

Copy `.env.example` to `.env`. Add Stripe/Whish keys on **Nilufer-back**, not here. Checkout stays pay-on-delivery until then.

Staff admin is the WinForms app in `Nilufer-system`.

Production: `npm run build` then serve `dist`. The Vite `/api` proxy does not exist in production — reverse-proxy `/api` and `/sanctum` to Laravel. See `Nilufer-back/docs/production.md`.
