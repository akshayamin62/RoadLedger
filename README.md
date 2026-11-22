# RoadLedger

Commercial vehicle management system for Jay Roadways and Jay Infra.

Track fleet vehicles, buyers/parties, transportation bills, partial payment collections, spare-part vendor bills and payments, and a complete activity history from one dashboard.

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS, Recharts, Lucide |
| Backend | Node.js, Express, Zod validation, JWT in HTTP-only cookies, bcrypt |
| Database | MongoDB + Mongoose (money stored as integer paise) |

## Features

- Email/password authentication with secure cookies and user-level data isolation
- Dashboard with live billing, collections, spare-part spend/paid totals, charts, and pending dues
- Vehicles (TM / Dumper) with unique registration numbers
- Parties with GST validation and company association (`JAY_ROADWAYS` / `JAY_INFRA`)
- Transactions with sequential serials, partial payments (NEFT / UPI / Cash / Cheque), payment editing, analytics, and filtered CSV export (one row per payment)
- Spare parts with Party Name/Bill no., partial vendor payments, analytics, and CSV export
- Immutable activity history (login, CRUD, payments)

## Project structure

```text
RoadLedger/
  backend/     Express REST API
  frontend/    Next.js dashboard
  README.md
```

## Prerequisites

- Node.js 20 or newer
- MongoDB running locally, or a MongoDB Atlas connection string

## Quick start

### 1. Backend

```bash
cd backend
copy .env.example .env
npm install
npm run seed
npm run dev
```

API: `http://localhost:5000`

Default seeded admin (change after first login):

- Email: `admin@roadledger.local`
- Password: `ChangeMe123!`

You can also create an account from `/register`.

### 2. Frontend

```bash
cd frontend
copy .env.example .env.local
npm install
npm run dev
```

App: `http://localhost:3000`

The Next.js app proxies `/api/*` to the Express backend so auth cookies stay first-party.

### Root helpers

From the repo root:

```bash
npm run seed
npm run dev:backend
npm run dev:frontend
```

## Environment variables

### Backend (`backend/.env`)

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default `5000`) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign auth tokens |
| `JWT_EXPIRES_IN` | Token lifetime (default `1d`) |
| `FRONTEND_ORIGIN` | Allowed CORS origin (default `http://localhost:3000`) |
| `COOKIE_NAME` | Auth cookie name |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME` | Seed admin credentials |

### Frontend (`frontend/.env.local`)

| Variable | Purpose |
| --- | --- |
| `BACKEND_URL` | Express base URL used by Next.js rewrites |
| `NEXT_PUBLIC_APP_NAME` | Display name |

## Modules

1. **Dashboard** — summary cards, recent bills/collections, pending dues, vehicle and spare-part summaries, monthly charts, date filters
2. **Add Vehicle** — create, edit, delete, search, filter by type
3. **Add Parties** — GST-validated buyers linked to JR or JI
4. **Transactions** — billing, multi-payment collections, cheque support, edit individual payments, analytics, filtered payment-row export
5. **Spare Parts** — vendor bills with Party Name/Bill no., partial payments, paid/pending tracking, analytics, export
6. **History** — automatic, read-only activity log

## Important business rules

- Every business record is scoped to the logged-in user
- Bill numbers and vehicle plates are unique per user
- Payments never exceed the bill amount; pending amount and status are calculated on the server
- Transaction analytics distinguish trip-period billing from payment-date collections
- Spare-part payments track money paid out to vendors
- Activity logs cannot be edited or deleted from the UI

## Production notes

1. Set a strong unique `JWT_SECRET`
2. Use `NODE_ENV=production` and HTTPS
3. Point `FRONTEND_ORIGIN` and `BACKEND_URL` at deployed hosts
4. Prefer a managed MongoDB cluster
5. Build and run:

```bash
cd backend && npm run build && npm start
cd frontend && npm run build && npm start
```

## Smoke test checklist

- [ ] Login with seeded admin
- [ ] Add a vehicle and a party
- [ ] Create a transaction with a partial payment
- [ ] Add another payment (including Cheque) and edit an existing payment from the eye/details dialog
- [ ] Export filtered transactions and confirm one CSV row per payment
- [ ] Add a spare part with Party Name/Bill no. and a vendor payment
- [ ] Confirm dashboard shows the 8th card for spare-part amount paid
- [ ] Confirm sidebar stays fixed while scrolling content
