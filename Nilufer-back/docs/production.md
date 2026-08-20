# Production checklist

Live apps: **Nilufer-website** (static `dist`) + **Nilufer-back** (PHP-FPM or `artisan serve` behind a reverse proxy) + **Nilufer-system** on staff PCs.

## Environment

Set these on the API host. Never commit real keys. In production, CORS allows `FRONTEND_URL` only — localhost origins are not added when `APP_ENV=production`.

```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://api.example.com
FRONTEND_URL=https://www.example.com
SANCTUM_STATEFUL_DOMAINS=www.example.com,example.com
SESSION_SECURE_COOKIE=true
SESSION_ENCRYPT=true
SANCTUM_TOKEN_EXPIRATION=480

MAIL_MAILER=smtp
MAIL_HOST=smtp.resend.com
MAIL_PORT=587
MAIL_USERNAME=resend
MAIL_PASSWORD=
MAIL_FROM_ADDRESS=hello@example.com

QUEUE_CONNECTION=database
```

## Reverse proxy

The Vite proxy exists only in `npm run dev`. Production must proxy:

| Path | Upstream |
|---|---|
| `/` | cinematic-v2 `dist/` (SPA fallback to `index.html`) |
| `/api` | Laravel |
| `/sanctum` | Laravel |
| `/storage` | Laravel public disk |
| `/sitemap.xml` | Laravel |
| `/up` | Laravel health |

On the SPA vhost add:

```
add_header X-Frame-Options "DENY" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
```

Staff desktop `Api:BaseUrl` = `https://api.example.com/api/v1` (or the same origin if API and site share a host).

## After deploy

```bash
php artisan migrate --force
php artisan storage:link
php artisan config:cache
php artisan route:cache
php artisan queue:work --tries=3
```

Keep a process manager on `queue:work` (Supervisor, NSSM, or Task Scheduler).

## Payments

Checkout is **cash on delivery only**. No Stripe or Whish keys are required. Staff mark an order paid in Nilufer-system after collecting cash.

## Product images

Uploads go to the `public` disk. `php artisan storage:link` is required or images 404.

## Analytics (optional)

In `Nilufer-website/.env` before `npm run build`:

```env
VITE_API_URL=/api/v1
VITE_PLAUSIBLE_DOMAIN=
VITE_GA_ID=
```
