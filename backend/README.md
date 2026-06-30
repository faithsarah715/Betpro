# BETPRO Backend (Express + PostgreSQL)

## 1) Install

```bash
cd backend
npm install
```

## 2) Configure env

Copy `.env.example` to `.env` and edit values:

```env
PORT=4000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/betpro
JWT_SECRET=replace-with-a-long-random-secret
CORS_ORIGIN=*
```

## 3) Initialize database

Create DB first (example):

```sql
CREATE DATABASE betpro;
```

Then run:

```bash
npm run db:init
```

## 4) Start API

```bash
npm run dev
```

API base URL: `http://localhost:4000/api`

## Endpoints

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me` (Bearer token)
- `GET /api/matches`
- `GET /api/wallet` (Bearer token)
- `POST /api/wallet/deposit` (Bearer token)
- `POST /api/wallet/withdraw` (Bearer token)
- `GET /api/transactions` (Bearer token)
- `GET /api/bets/history` (Bearer token)
- `POST /api/bets/place` (Bearer token)

## Frontend Integration Notes

Frontend reads API base from localStorage key `betproApiBase` (default: `http://localhost:4000/api`).
If backend is unavailable, the app falls back to local prototype behavior.
