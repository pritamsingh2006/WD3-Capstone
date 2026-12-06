# 💰 FinTrack – Personal Finance & Expense Management System

A full-stack MERN application to record income and expenses, set monthly budgets, and understand spending patterns through charts.

## Features

**Core (as per capstone guidelines)**
- User registration, login and logout (JWT authentication, bcrypt-hashed passwords)
- Add, update and delete transactions (full CRUD)
- Categorised income and expenses
- Monthly budget management (per category)
- Expense analytics and charts (category pie chart, 6-month income vs expense bars)
- Transaction history with search, filters and pagination

**Extra features (beyond the minimum)**
1. **Budget alerts** – warnings at 80% usage and alerts when a budget is exceeded (shown on the dashboard and budgets page)
2. **CSV export** – download the (filtered) transaction history as a CSV report
3. Savings-rate KPI and role field (`user` / `admin`) with role-based authorization middleware

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, React Router, Axios, Recharts |
| Backend | Node.js, Express.js |
| Database | MongoDB (Mongoose) – MongoDB Atlas in production |
| Auth | JWT + bcryptjs |
| Deployment | Vercel (single project: static frontend + serverless API) |

## Project Structure

```
finance-tracker/
├── api/index.js   # Vercel serverless entry (wraps the Express app)
├── vercel.json    # build + rewrites for single-project deploy
├── client/   # React app (Vite)
│   └── src/{pages,components,context}
└── server/   # Express API
    ├── models/      User, Transaction, Budget
    ├── routes/      auth, transactions, budgets, analytics
    ├── middleware/  auth (protect, authorize)
    └── config/db.js
```

## Database Schema

- **User**: name, email (unique), password (hashed), role, currency
- **Transaction**: user (ref), type (`income|expense`), amount, category, description, date
- **Budget**: user (ref), month (`YYYY-MM`), category, limit — unique per (user, month, category)

## REST API

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login, returns JWT |
| GET/PUT | `/api/auth/me` | Get / update profile |
| GET | `/api/transactions` | List (filters: type, category, from, to, q, page, limit) |
| POST | `/api/transactions` | Create |
| PUT | `/api/transactions/:id` | Update |
| DELETE | `/api/transactions/:id` | Delete |
| GET | `/api/transactions/export` | CSV export |
| GET | `/api/budgets?month=YYYY-MM` | Budgets with spent / status |
| PUT | `/api/budgets` | Create or update a budget |
| DELETE | `/api/budgets/:id` | Delete a budget |
| GET | `/api/analytics/summary?month=YYYY-MM` | Totals, category breakdown, 6-month trend |

All routes except register/login require `Authorization: Bearer <token>`. Every query is scoped to the logged-in user.

## Demo Data

- **Login page -> "Try demo account"**: one click signs in as `demo@fintrack.app` / `demo1234` with 6 months of sample transactions and budgets (reset to a fresh copy on every click).
- **Empty dashboard -> "Load sample data"**: fills your own (empty) account with the same sample data.
- **CLI seed**: `cd server && npm run seed` (needs `server/.env` with `MONGO_URI`) creates/resets the demo account.

## Run Locally

Prerequisites: Node.js 18+, a MongoDB Atlas connection string (or local MongoDB).

```bash
# 1. Backend
cd server
cp .env.example .env      # fill in MONGO_URI and JWT_SECRET
npm install
npm run dev               # http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
npm run dev               # http://localhost:5173
```

## Deploy on Vercel (frontend + backend in ONE project)

The repo root contains `vercel.json` and `api/index.js`, so a single Vercel project builds the React app (`client/dist`) and runs the Express API as a serverless function on the same domain (`/api/*`). No CORS setup or API URL is needed.

1. **MongoDB Atlas**: create a free cluster, add a database user, allow `0.0.0.0/0` in Network Access, copy the connection string (add `/finance-tracker` as the database name).
2. Push the repo to GitHub.
3. Vercel -> *Add New Project* -> import the repo. Leave **Root Directory** as the repo root (do NOT set it to `client` or `server`). Framework Preset: *Other*.
4. Add environment variables: `MONGO_URI` and `JWT_SECRET`.
5. Deploy. Open `https://<project>.vercel.app/api/health` (should show `{"ok":true}`), then the site itself.

Changing env vars later requires a redeploy.

## Live Links

- Live app: _add your Vercel URL_
