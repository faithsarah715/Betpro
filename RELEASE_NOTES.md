# BETPRO — Release Notes

## v1.0.0 — Production Hardening (2026-06-30)

First production-candidate release. This pass focused on release engineering and
security hardening. **No UI changes, no feature removals** — all existing
functionality is preserved.

### Security
- **Admin login fixed & hardened.** `ADMIN_PASSWORD` is now bcrypt-only with no
  hardcoded plaintext fallback in source; the value is read from `.env` only.
- **Strong secrets generated** for production: 64-byte hex `JWT_SECRET` and a
  random `ADMIN_KEY` written to `backend/.env.production`. Dev placeholders
  replaced so the server boots without insecure-default warnings.
- **`trust proxy` enabled** in production/staging. Behind Nginx, rate limiting
  now keys on the real client IP (previously all traffic appeared to originate
  from the proxy, making per-client limits global) and audit logs record the
  true client IP.

### Reliability / Ops
- **Scheduled jobs are now cluster-safe.** The 6-hour fraud scan runs on a single
  PM2 worker (`NODE_APP_INSTANCE 0`) instead of once per worker, enabling safe
  horizontal scaling via PM2 cluster mode.
- **PM2 process management** added: `ecosystem.config.cjs` with cluster mode,
  autorestart, memory cap (500M), and graceful shutdown handling.

### Deployment
- Added **PM2 + Nginx + Let's Encrypt** deployment path alongside the existing
  Docker option:
  - `ecosystem.config.cjs` — PM2 app definition.
  - `deploy/nginx/betpro-pm2.conf` — TLS reverse proxy + static frontend host
    with asset caching and an Nginx-level rate-limit zone.
- New docs: `DEPLOYMENT.md`, `SECURITY_CHECKLIST.md`, `PRODUCTION_CHECKLIST.md`.

### Email
- Added `backend/src/scripts/checkEmail.js` and `npm run check:email` to verify
  SMTP credentials (and optionally send a live test) before go-live.
- `EMAIL_FROM` aligned to the configured sender address.

### Version control
- Repository re-initialized (previous `.git` was empty/corrupt) with a clean
  baseline commit; `.gitignore` confirmed to exclude all `.env*` secret files
  and `node_modules`.

### Files changed (backend)
- `server.js` — `trust proxy`; cluster-safe scheduler guard.
- `src/routes/admin.js` — removed hardcoded `ADMIN_PASSWORD` fallback.
- `.env`, `.env.production` — real secrets; SMTP wiring.
- `package.json` — `check:email` script.
- `src/scripts/checkEmail.js` — new SMTP verifier.

### Operator actions required before go-live
See `PRODUCTION_CHECKLIST.md`. In short: real DB creds, live payment keys, SMTP
App Password, production `CORS_ORIGINS`/domain, TLS certificate, and DB backups.

### Known limitations / recommendations (non-blocking)
- Payment confirmation is redirect+verify based; adding gateway **webhooks** is
  recommended as a backstop.
- Email verification is required for deposits/bets — SMTP **must** be configured
  or users cannot complete the funnel.
- `schema.sql` documents only the original 4 tables; the live schema (26 tables)
  is built by in-code idempotent migrations. Consider regenerating `schema.sql`
  from a `mysqldump --no-data` for documentation parity.
