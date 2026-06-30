# BETPRO — Production Readiness Checklist

Work top to bottom. `[ ]` = operator action required before go-live.
`[x]` = done in the codebase / this release-engineering pass.

---

## 1. Code & Build
- [x] Backend boots cleanly (`node --env-file=.env server.js`) — DB connects, migrations run.
- [x] Idempotent startup migrations create/upgrade all 26 tables automatically.
- [x] Graceful shutdown on SIGTERM/SIGINT (drains requests, closes pool).
- [x] `npm ci --omit=dev` produces a clean production install.
- [ ] Tag the release in git (`git tag vX.Y.Z && git push --tags`).

## 2. Environment / Secrets
- [x] Strong `JWT_SECRET` (64-byte hex) generated in `.env.production`.
- [x] Strong `ADMIN_KEY` generated in `.env.production`.
- [x] `ADMIN_PASSWORD` stored as bcrypt hash (no plaintext).
- [x] Secrets are git-ignored; only `.env.example` is tracked.
- [x] Production fail-fast on insecure-default or missing env vars.
- [ ] Real `DB_HOST/USER/PASSWORD/NAME` set for the production MySQL.
- [ ] `CORS_ORIGINS`, `FRONTEND_URL`, `FRONTEND_BASE_URL` = real domain.

## 3. Database
- [ ] Dedicated `betpro_production` DB + least-privilege user created.
- [ ] First-boot migration verified (tables present, `/health` returns `connected`).
- [ ] Automated **off-box backups** scheduled (`mysqldump` cron or managed snapshots).
- [ ] Restore drill performed at least once.

## 4. Email (SMTP)
- [x] Email code wired for verification, password reset, withdrawal status.
- [x] `npm run check:email` verifier script available.
- [ ] `EMAIL_USER` / `EMAIL_PASS` (Gmail App Password or provider creds) set.
- [ ] `npm run check:email you@example.com` sends a real test successfully.

## 5. Payments
- [x] Paystack + Flutterwave integrated, keys read from env only.
- [x] Server-side, idempotent verification with amount/reference matching.
- [x] Test↔live switch is a key swap in `.env.production` (URLs are constant).
- [ ] Live keys installed and a real low-value end-to-end deposit tested.
- [ ] (Recommended) Gateway webhooks configured as a backstop.

## 6. Process management (PM2)
- [x] `ecosystem.config.cjs` present (cluster mode, autorestart, mem cap, graceful kill).
- [x] Scheduled jobs guarded to a single worker (cluster-safe).
- [ ] `pm2 start ecosystem.config.cjs --env production` running.
- [ ] `pm2 save && pm2 startup` configured for reboot persistence.
- [ ] `pm2 install pm2-logrotate` for log rotation.

## 7. Web server / TLS (Nginx + Let's Encrypt)
- [x] `deploy/nginx/betpro-pm2.conf` provided (static frontend + API proxy + caching).
- [x] `trust proxy` set in app so client IPs/rate-limits are correct behind Nginx.
- [ ] Domain DNS A/AAAA records point at the server.
- [ ] `certbot --nginx` certificate issued; HTTP→HTTPS redirect live.
- [ ] `certbot renew --dry-run` passes (auto-renew confirmed).
- [ ] SSL Labs grade A or better.

## 8. Observability
- [x] `/health` endpoint (real DB ping) for uptime monitors / load balancers.
- [x] Request IDs + structured error logging; no stack traces in prod responses.
- [x] Admin audit logs with IP + user agent.
- [ ] External uptime monitor pointed at `/health`.
- [ ] Log aggregation / alerting (optional but recommended).

## 9. Functional smoke test (post-deploy)
- [ ] Register → receive verification email → verify.
- [ ] Login (user) → token issued; expired token rejected.
- [ ] Deposit via gateway (test card) → wallet credited exactly once.
- [ ] Place bet → balance debited → bet recorded.
- [ ] Withdraw → submitted email → admin approve/reject → status email.
- [ ] Admin login → admin-only routes reachable; non-admin token rejected (403).

## 10. Legal / Compliance (betting-specific — operator responsibility)
- [ ] Gambling licence valid for target jurisdiction(s).
- [ ] KYC review workflow staffed (`/api/admin/kyc`).
- [ ] Responsible-gambling limits & self-exclusion tested (`/api/rg`).
- [ ] Terms, Privacy, AML/KYC policy published.
- [ ] Geo-restrictions / age verification enforced as required.
