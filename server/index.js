import 'dotenv/config';
import 'express-async-errors'; // lets async route handlers throw into the error middleware
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import authRoutes from './routes/auth.js';
import transactionRoutes from './routes/transactions.js';
import budgetRoutes from './routes/budgets.js';
import analyticsRoutes from './routes/analytics.js';

const app = express();

// CORS: allow the deployed frontend (comma-separated list supported) + local dev
const allowed = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim());
app.use(
  cors((req, cb) => {
    const origin = req.headers.origin;
    let sameHost = false;
    try { sameHost = !!origin && new URL(origin).host === req.headers.host; } catch { /* ignore */ }
    // Allow: non-browser calls, same-origin calls (single Vercel project), and listed origins
    const ok = !origin || sameHost || allowed.includes(origin);
    cb(null, { origin: ok, credentials: true });
  })
);
app.use(express.json({ limit: '1mb' }));

// Connect to MongoDB on every request (cached, so cheap) — required for serverless
app.use(async (_req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (e) {
    console.error('DB connection failed:', e.message);
    res.status(500).json({ message: 'Database connection failed' });
  }
});

app.get('/', (_req, res) => res.json({ message: 'Finance Tracker API is running' }));
app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/analytics', analyticsRoutes);

// 404
app.use((req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` }));

// Central error handler (Mongoose validation, duplicate keys, etc.)
app.use((err, _req, res, _next) => {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  }
  if (err.code === 11000) return res.status(409).json({ message: 'Duplicate value' });
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

export default app;
