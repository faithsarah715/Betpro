# BETPRO front-end prototype

A responsive sportsbook prototype built with plain HTML, CSS, and JavaScript.

## Run locally

Open `index.html`, or serve this folder with any static web server. Sign in with any non-empty email and password.

## Run with backend (Express + PostgreSQL)

1. Start the API:

```text
cd backend
npm install
copy .env.example .env
```

2. Edit `backend/.env` and set `DATABASE_URL` and `JWT_SECRET`.

3. Initialize DB:

```text
npm run db:init
```

4. Run API:

```text
npm run dev
```

Default API URL is `http://localhost:4000/api`. Frontend auth, matches, wallet, transactions and bets are now backend-ready with local fallback.

## Structure

```text
assets/
  css/
    app.css       Shared sportsbook and account design system
    auth.css      Login and registration experience
  js/
    app.js        Shared shell, markets, bet slip, wallet, and local state
    auth.js       Prototype login and registration flow
images/           Team crests
*.html            Small route entry points
```

## Prototype boundaries

Account, wallet, bet, and transaction data use `localStorage`. Before handling real users or money, replace this with a secure backend, server-side authentication, payment-provider integration, audit logging, age/KYC checks, responsible-gaming controls, and jurisdiction-specific compliance.
