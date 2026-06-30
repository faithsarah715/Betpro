# BETPRO — Environment Setup Guide

## Overview

The backend supports three environments, each with its own configuration file.

| Environment | Command          | Config file          | DB              |
|-------------|------------------|----------------------|-----------------|
| Development | `npm run dev`    | `.env.development`   | `betpro`        |
| Staging     | `npm run staging`| `.env.staging`       | `betpro_staging`|
| Production  | `npm start`      | `.env.production`    | `betpro_production` |

---

## How it works

Node.js 20.6+ `--env-file` flag loads config files before the process starts.
Each `npm` script chains two files: the base `.env` (shared defaults) then the
environment-specific file which **overrides** any duplicate keys.

```
npm run dev
  → node --env-file=.env --env-file=.env.development --watch server.js

npm run staging
  → node --env-file=.env --env-file=.env.staging server.js

npm start
  → node --env-file=.env --env-file=.env.production server.js
```

---

## Initial Setup

### 1. Copy the base config
```bash
cd backend
cp .env.example .env
# Fill in DB_PASSWORD, JWT_SECRET, ADMIN_KEY, ADMIN_PASSWORD
```

### 2. Create environment-specific files
The three `.env.*` files are already pre-populated with safe defaults.
Edit each one for your actual setup:

```bash
# Development (uses local DB: betpro)
# .env.development is ready to use as-is for local development

# Staging — change these:
nano .env.staging
# DB_NAME=betpro_staging
# JWT_SECRET=<generate a real 64-char hex secret>
# ADMIN_KEY=<generate a real key>

# Production — fill in ALL placeholders before going live:
nano .env.production
# DB_HOST=<your production DB host>
# DB_NAME=betpro_production
# JWT_SECRET=<unique 64-char hex secret>
# PAYSTACK_SECRET_KEY=sk_live_...
# CORS_ORIGINS=https://yourdomain.com
```

### 3. Generate secure secrets
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
Run this three times — one secret each for dev, staging, and production.

### 4. Create the staging database
```sql
CREATE DATABASE betpro_staging CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
Then run migrations: `npm run staging` — the server auto-runs migrations on startup.

---

## Environment Differences

### Development (`NODE_ENV=development`)
- `morgan` logs in `dev` format (coloured, verbose)
- Full stack traces on errors
- `--watch` flag enabled (auto-restarts on file change)
- Weak secrets are tolerated (only for local use)

### Staging (`NODE_ENV=staging`)
- `morgan` logs in `short` format
- Stack traces suppressed (like production)
- **Staging banner** shown in the frontend: yellow bar at top of every page
- Test payment keys only — never use live keys in staging
- Separate database so production data is never at risk

### Production (`NODE_ENV=production`)
- `morgan` logs in `combined` format (Apache-style, suitable for log aggregators)
- Stack traces fully suppressed
- No debug information exposed in API responses
- Server refuses to start if insecure default secrets are detected
- No staging banner

---

## Frontend API URL

The frontend reads `localStorage.betproApiBase` as the API base URL, falling
back to `http://127.0.0.1:3000/api`. To point to a different backend:

```javascript
// In browser console or in your deploy script:
localStorage.setItem('betproApiBase', 'https://api.yourdomain.com/api');
```

---

## Staging Banner

When `NODE_ENV=staging`, the backend's `GET /api/info` endpoint returns
`{ "environment": "staging" }`. The frontend `app.js` reads this on every
page load and injects a fixed yellow banner:

```
⚠ STAGING ENVIRONMENT — Test only. Do not use real money.
```

This banner is invisible in development and production.

---

## Checklist before going to Production

- [ ] `.env.production` has no placeholder values
- [ ] `JWT_SECRET` is a unique 64-char hex string (not shared with staging)
- [ ] `ADMIN_KEY` and `ADMIN_PASSWORD` are strong and unique
- [ ] `CORS_ORIGINS` contains only your real domain(s)
- [ ] `DB_HOST` points to your production database server
- [ ] `PAYSTACK_SECRET_KEY` starts with `sk_live_` (not `sk_test_`)
- [ ] `FLUTTERWAVE_SECRET_KEY` starts with `FLWSECK-` (not `FLWSECK_TEST-`)
- [ ] `.env.production` is in `.gitignore` and NOT committed to git
- [ ] Uploads directory is on persistent storage (not wiped on deploy)
- [ ] KYC uploads directory (`uploads/kyc/`) is backed up regularly
