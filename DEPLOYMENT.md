# BETPRO — Production Deployment Guide (Node + PM2 + Nginx + HTTPS)

This guide deploys BETPRO on a single Ubuntu/Debian server using **PM2** for the
Node backend and **Nginx** as the TLS-terminating reverse proxy and static host,
with **Let's Encrypt** certificates.

> A Docker-based path also exists (`docker-compose.prod.yml`, `Dockerfile`,
> `nginx/conf.d/betpro.conf`). Use **either** PM2 **or** Docker — not both. This
> document covers the PM2 path.

---

## 0. Architecture

```
            ┌────────────────────────── Server ──────────────────────────┐
 Internet → │  Nginx :443 (TLS, Let's Encrypt)                            │
            │    ├── /            → static frontend  (/var/www/betpro)    │
            │    ├── /assets,/img → static (cached)                       │
            │    └── /api, /health, /uploads → 127.0.0.1:3000 (PM2)       │
            │                                                             │
            │  PM2 cluster → Node (backend/server.js)  ──→ MySQL :3306    │
            └─────────────────────────────────────────────────────────────┘
```

---

## 1. Prerequisites

| Component | Version | Notes |
|-----------|---------|-------|
| Node.js   | ≥ 20.6  | `--env-file` support is required (24.x recommended) |
| MySQL     | ≥ 8.0   | Dedicated DB + non-root user |
| Nginx     | ≥ 1.25  | `http2 on;` directive syntax |
| PM2       | latest  | `npm i -g pm2` |
| certbot   | latest  | `sudo apt install certbot python3-certbot-nginx` |
| Domain    | —       | DNS A/AAAA records pointing at the server |

---

## 2. Provision the database

```sql
CREATE DATABASE betpro_production CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'betpro_prod_user'@'localhost' IDENTIFIED BY 'STRONG_PASSWORD_HERE';
GRANT SELECT, INSERT, UPDATE, DELETE ON betpro_production.* TO 'betpro_prod_user'@'localhost';
FLUSH PRIVILEGES;
```

Schema/tables are created **automatically** on first boot by the idempotent
migrations in `backend/server.js` (`runMigrations()`). No manual import needed.
To verify connectivity before launch:

```bash
mysql -u betpro_prod_user -p betpro_production -e "SELECT 1;"
```

---

## 3. Get the code & install deps

```bash
sudo mkdir -p /var/www/betpro
sudo chown -R $USER:$USER /var/www/betpro
git clone <your-repo> /var/www/betpro
cd /var/www/betpro/backend
npm ci --omit=dev
```

---

## 4. Configure environment (secrets)

Secrets live **only** in `backend/.env` + `backend/.env.production` (both
git-ignored). Production overrides dev because it is loaded last.

```bash
cd /var/www/betpro/backend
cp .env.example .env            # base/non-secret defaults
nano .env.production            # fill in the values below
```

Required production values in `backend/.env.production`:

| Key | How to set |
|-----|-----------|
| `DB_HOST/DB_USER/DB_PASSWORD/DB_NAME` | from step 2 |
| `JWT_SECRET` | pre-generated 128-hex value (rotate with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`) |
| `ADMIN_KEY` | pre-generated random key |
| `ADMIN_EMAIL` | your admin login email |
| `ADMIN_PASSWORD` | **bcrypt hash** — `node -e "require('bcryptjs').hash('YourPass',12).then(console.log)"` |
| `CORS_ORIGINS` | `https://yourdomain.com` (exact, no trailing slash) |
| `FRONTEND_URL` / `FRONTEND_BASE_URL` | `https://yourdomain.com` |
| `PAYSTACK_SECRET_KEY` / `PAYSTACK_PUBLIC_KEY` | **live** `sk_live_…` / `pk_live_…` |
| `FLUTTERWAVE_SECRET_KEY` / `FLUTTERWAVE_PUBLIC_KEY` | **live** `FLWSECK-…` / `FLWPUBK-…` |
| `EMAIL_HOST/PORT/SECURE/USER/PASS/FROM` | SMTP (see step 5) |

> The server **refuses to start in production** if `JWT_SECRET`, `ADMIN_KEY`, or
> `ADMIN_PASSWORD` are still the known insecure defaults, or if any
> `REQUIRED_ENV` key is missing. This is intentional fail-fast behaviour.

---

## 5. Configure SMTP (transactional email)

BETPRO sends email verification, password reset, and withdrawal status emails.
With Gmail:

1. Enable 2-Step Verification on the Google account.
2. Create an **App Password**: https://myaccount.google.com/apppasswords
3. Set in `.env.production`:
   ```
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_SECURE=false
   EMAIL_USER=you@gmail.com
   EMAIL_PASS=<16-char app password>
   EMAIL_FROM=BETPRO <you@gmail.com>
   ```
4. Verify before launch:
   ```bash
   npm run check:email                 # verifies connection + credentials
   npm run check:email you@example.com # also sends a live test email
   ```

> If SMTP is left unconfigured the app still runs, but email verification (a
> prerequisite for deposits/bets) cannot complete. For high volume use a
> dedicated provider (SendGrid/SES/Postmark) instead of Gmail.

---

## 6. Start the backend with PM2

```bash
cd /var/www/betpro
pm2 start ecosystem.config.cjs --env production
pm2 save                 # persist process list
pm2 startup              # print the systemd command — run it to enable boot-start
pm2 status
pm2 logs betpro-api      # tail logs; look for "🚀 BETPRO Server"
```

Zero-downtime deploys later:

```bash
cd /var/www/betpro && git pull
cd backend && npm ci --omit=dev
pm2 reload betpro-api    # rolling restart across cluster workers
```

Optional log rotation:

```bash
pm2 install pm2-logrotate
```

---

## 7. Nginx + HTTPS

```bash
# 1. Install the site config (edit domain + root inside it first)
sudo cp deploy/nginx/betpro-pm2.conf /etc/nginx/sites-available/betpro
sudo ln -s /etc/nginx/sites-available/betpro /etc/nginx/sites-enabled/betpro
sudo mkdir -p /var/www/certbot

# 2. Test & reload (HTTP only at this point)
sudo nginx -t && sudo systemctl reload nginx

# 3. Issue the Let's Encrypt certificate
sudo certbot --nginx -d betpro.com -d www.betpro.com \
  --redirect --agree-tos -m admin@yourdomain.com --no-eff-email

# 4. Reload with TLS
sudo nginx -t && sudo systemctl reload nginx
```

Certbot installs a systemd timer that auto-renews. Verify:

```bash
sudo certbot renew --dry-run
```

---

## 8. Post-deploy smoke test

```bash
curl -s https://betpro.com/health                 # {"success":true,"database":"connected"}
curl -s https://betpro.com/api/info               # {"environment":"production"}
curl -sI https://betpro.com/ | grep -i strict     # HSTS header present
# Admin login (expect a token):
curl -s -X POST https://betpro.com/api/admin/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@yourdomain.com","password":"<your admin password>"}'
```

Then open `https://betpro.com` and confirm: register → verify email → deposit
(test card) → place bet → withdraw.

---

## 9. Rollback

```bash
cd /var/www/betpro
git checkout <previous-good-tag>
cd backend && npm ci --omit=dev
pm2 reload betpro-api
```

Migrations are additive/idempotent, so rolling code back does not require a DB
rollback. If a release added a column a prior version doesn't use, that is
harmless (the column simply goes unused).

---

## 10. Operational reference

| Action | Command |
|--------|---------|
| Status / metrics | `pm2 status`, `pm2 monit` |
| Logs | `pm2 logs betpro-api` |
| Restart | `pm2 reload betpro-api` |
| Stop | `pm2 stop betpro-api` |
| Nginx reload | `sudo systemctl reload nginx` |
| Cert renew (manual) | `sudo certbot renew` |
| DB backup | `mysqldump -u betpro_prod_user -p betpro_production > backup_$(date +%F).sql` |
