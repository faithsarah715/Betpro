# BETPRO — Security Checklist

Status legend: ✅ implemented & verified · ⚠️ needs operator action before go-live · ❌ not present

Last reviewed: 2026-06-30 (Release Engineering pass)

---

## Authentication & Sessions
- ✅ Passwords hashed with **bcrypt cost 12** (`authController.js` — `bcrypt.hash(pw, 12)`); no plaintext stored.
- ✅ Login compares with `bcrypt.compare`; failed attempts increment `failed_logins`.
- ✅ **Access JWT expires in 1h** (`JWT_EXPIRY`), signed with `issuer:betpro / audience:betpro-client`.
- ✅ **Refresh tokens**: 30-day, `httpOnly` + `secure` (prod) + `sameSite:Strict` cookie; rotated via `POST /api/auth/refresh`.
- ✅ Session inactivity timeout (`SESSION_TIMEOUT_MINS`, default 120) via `requireActiveSession`.
- ✅ `requireAuth` rejects missing/invalid/expired tokens and tokens without a subject.
- ⚠️ Set a strong **`ADMIN_PASSWORD` bcrypt hash** and unique `ADMIN_EMAIL` in `.env.production`.

## Admin
- ✅ Admin login is **bcrypt-only** — plaintext `ADMIN_PASSWORD` is rejected with a 500 (no silent fallback after this release).
- ✅ Admin JWT expires in **12h**, scoped `audience:betpro-admin`; `requireAdmin` enforces `role==='admin'` + audience/issuer.
- ✅ Admin actions are written to `admin_logs` with `ip_address` + `user_agent`; sensitive fields redacted.
- ✅ No hardcoded admin credential fallback in source (`ADMIN_PASSWORD` read from env only).

## Secrets management
- ✅ All secrets loaded from `.env` / `.env.production` (git-ignored) — **none committed** (`git ls-files` shows only `.env.example`).
- ✅ No payment keys, JWT secret, or DB password hardcoded in source.
- ✅ Production **fails to boot** if `JWT_SECRET` / `ADMIN_KEY` / `ADMIN_PASSWORD` are insecure defaults, or any `REQUIRED_ENV` is missing.
- ✅ Strong `JWT_SECRET` (64-byte hex) and `ADMIN_KEY` generated for `.env.production`.
- ⚠️ **Rotate** `JWT_SECRET` / `ADMIN_KEY` periodically and after any suspected exposure.

## Transport & Headers
- ✅ **HTTPS** enforced at Nginx; HTTP 301→HTTPS.
- ✅ **HSTS** (`max-age=63072000; includeSubDomains; preload`) at Nginx and in Helmet (prod).
- ✅ Helmet: CSP, `noSniff`, `frameguard:deny`, `hidePoweredBy`, referrer policy, COOP/CORP.
- ✅ `x-powered-by` disabled; `server_tokens off` in Nginx.
- ⚠️ Modern TLS (1.2/1.3) — confirm with SSL Labs after certs are issued (target A/A+).

## CORS & CSRF
- ✅ CORS is an **allowlist** (`CORS_ORIGINS`), `credentials:true`; non-listed origins rejected.
- ✅ Origin/Referer check on state-changing methods (defence-in-depth).
- ✅ Auth via `Authorization` header (not ambient cookies) for API calls → low CSRF surface.
- ⚠️ Set `CORS_ORIGINS` to the **exact** production domain (no `*`, no trailing slash).

## Rate limiting & Abuse
- ✅ Tiered limiters: auth 10/15m, register 5/h, password-reset 3/h, payments 20/h, payment-verify 30/15m, global API 300/15m.
- ✅ **`trust proxy` enabled in prod/staging** so limits key on the real client IP behind Nginx (fixed this release).
- ✅ Nginx `limit_req` zone as an additional edge layer.
- ✅ Scheduled fraud scan (`runScheduledFraudScan`) every 6h; cluster-safe (single worker).

## Input validation & Data access
- ✅ `express-validator` chains (`middleware/validate.js`) on user-facing routes.
- ✅ Parameterised SQL everywhere (mysql2 `?` placeholders); `multipleStatements` disabled.
- ✅ JSON body size capped (10kb default; higher only on explicit bulk-import routes).
- ✅ Wallet credits use `SELECT … FOR UPDATE` inside a transaction (no double-credit races).

## Payments
- ✅ Server-authoritative verification — wallet credited only after a live gateway `verify` call, never on client claim.
- ✅ **Idempotent** verification (already-success short-circuits; failed/cancelled cannot be re-credited).
- ✅ Flutterwave verification matches **amount + tx_ref** before crediting.
- ✅ Email verification required before deposit/bet/payment (`requireEmailVerified`).
- ⚠️ Switch test→live keys in `.env.production` only when ready for real money.
- ⚠️ Recommended (not blocking): add gateway **webhooks** (Paystack `charge.success`, Flutterwave) as a backstop for users who close the browser before the redirect.

## Error handling & Logging
- ✅ Central error handler — **no stack traces in production**; standardized `{success,message,code?}` envelope.
- ✅ Per-request IDs for traceability; `morgan` combined logs in prod.
- ✅ `uncaughtException` / `unhandledRejection` logged then fail-fast.

## Outstanding operator actions before go-live (⚠️ summary)
1. Fill real DB creds, live payment keys, SMTP App Password in `.env.production`.
2. Set a strong bcrypt `ADMIN_PASSWORD` + real `ADMIN_EMAIL`.
3. Set `CORS_ORIGINS` / `FRONTEND_URL` to the production domain.
4. Issue TLS cert; verify SSL Labs grade.
5. (Recommended) add payment webhooks; configure off-box DB backups.
