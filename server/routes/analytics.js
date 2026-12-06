import { Router } from 'express';
import Transaction from '../models/Transaction.js';
import { protect } from '../middleware/auth.js';
import { monthRange } from './budgets.js';

const router = Router();
router.use(protect);

// GET /api/analytics/summary?month=2026-12
router.get('/summary', async (req, res) => {
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : new Date().toISOString().slice(0, 7);
  const { start, end } = monthRange(month);
  const uid = req.user._id;

  // Last 6 months window (ending at selected month)
  const [y, m] = month.split('-').map(Number);
  const trendStart = new Date(y, m - 6, 1);

  const [totals, byCategory, trend, recent] = await Promise.all([
    Transaction.aggregate([
      { $match: { user: uid, date: { $gte: start, $lt: end } } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
    Transaction.aggregate([
      { $match: { user: uid, type: 'expense', date: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
    ]),
    Transaction.aggregate([
      { $match: { user: uid, date: { $gte: trendStart, $lt: end } } },
      {
        $group: {
          _id: { m: { $dateToString: { format: '%Y-%m', date: '$date' } }, t: '$type' },
          total: { $sum: '$amount' },
        },
      },
    ]),
    Transaction.find({ user: uid }).sort({ date: -1, createdAt: -1 }).limit(5),
  ]);

  const income = totals.find((t) => t._id === 'income')?.total || 0;
  const expense = totals.find((t) => t._id === 'expense')?.total || 0;

  // Build a continuous 6-month series
  const series = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    series.push({
      month: key,
      income: trend.find((t) => t._id.m === key && t._id.t === 'income')?.total || 0,
      expense: trend.find((t) => t._id.m === key && t._id.t === 'expense')?.total || 0,
    });
  }

  res.json({
    month,
    income,
    expense,
    balance: income - expense,
    savingsRate: income > 0 ? Math.round(((income - expense) / income) * 100) : 0,
    byCategory: byCategory.map((c) => ({ category: c._id, total: c.total })),
    trend: series,
    recent,
  });
});

export default router;
