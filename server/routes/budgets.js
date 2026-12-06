import { Router } from 'express';
import mongoose from 'mongoose';
import Budget from '../models/Budget.js';
import Transaction, { EXPENSE_CATEGORIES } from '../models/Transaction.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

export const monthRange = (month) => {
  const [y, m] = month.split('-').map(Number);
  return { start: new Date(y, m - 1, 1), end: new Date(y, m, 1) };
};
const currentMonth = () => new Date().toISOString().slice(0, 7);

// GET /api/budgets?month=2026-12  -> budgets with spent/remaining/status (extra feature #2: budget alerts)
router.get('/', async (req, res) => {
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : currentMonth();
  const { start, end } = monthRange(month);
  const [budgets, spentAgg] = await Promise.all([
    Budget.find({ user: req.user._id, month }).sort({ category: 1 }),
    Transaction.aggregate([
      { $match: { user: req.user._id, type: 'expense', date: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
    ]),
  ]);
  const spentMap = Object.fromEntries(spentAgg.map((s) => [s._id, s.total]));
  const items = budgets.map((b) => {
    const spent = spentMap[b.category] || 0;
    const pct = (spent / b.limit) * 100;
    return {
      _id: b._id, month: b.month, category: b.category, limit: b.limit, spent,
      remaining: b.limit - spent, percent: Math.round(pct),
      status: pct >= 100 ? 'exceeded' : pct >= 80 ? 'warning' : 'ok',
    };
  });
  res.json({ month, items, categories: EXPENSE_CATEGORIES });
});

// PUT /api/budgets  -> create or update a budget for (month, category)
router.put('/', async (req, res) => {
  const { month, category, limit } = req.body;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) return res.status(400).json({ message: 'Month must be YYYY-MM' });
  if (!EXPENSE_CATEGORIES.includes(category)) return res.status(400).json({ message: 'Invalid category' });
  const lim = Number(limit);
  if (!Number.isFinite(lim) || lim < 1) return res.status(400).json({ message: 'Limit must be a positive number' });

  const budget = await Budget.findOneAndUpdate(
    { user: req.user._id, month, category },
    { limit: lim },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json(budget);
});

// DELETE /api/budgets/:id
router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
  const b = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!b) return res.status(404).json({ message: 'Budget not found' });
  res.json({ message: 'Deleted' });
});

export default router;
