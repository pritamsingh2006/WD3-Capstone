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
| Deployment | Vercel (frontend + backend as two projects) |

## Project Structure

```
finance-tracker/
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
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev               # http://localhost:5173
```

## Deploy on Vercel

Deploy **two** Vercel projects from the same GitHub repo.

1. **MongoDB Atlas**: create a free cluster → Database Access (create user) → Network Access → allow `0.0.0.0/0` → copy the connection string.
2. **Backend project**: Vercel → *Add New Project* → import repo → **Root Directory: `server`** → add env vars `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (set after step 3) → Deploy. Check `https://<backend>.vercel.app/api/health`.
3. **Frontend project**: *Add New Project* → same repo → **Root Directory: `client`** (Framework: Vite) → env var `VITE_API_URL = https://<backend>.vercel.app/api` → Deploy.
4. Go back to the backend project → set `CLIENT_URL = https://<frontend>.vercel.app` → **Redeploy**.

## Live Links

- Live app: _add your Vercel frontend URL_
- API: _add your Vercel backend URL_
