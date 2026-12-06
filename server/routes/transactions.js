import { Router } from 'express';
import mongoose from 'mongoose';
import Transaction, { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../models/Transaction.js';
import { protect } from '../middleware/auth.js';
import { loadDemoData } from '../seed/demoData.js';

const router = Router();
router.use(protect);

function validate(body) {
  const { type, amount, category, date } = body;
  if (!['income', 'expense'].includes(type)) return 'Type must be income or expense';
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt <= 0) return 'Amount must be a positive number';
  const allowed = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  if (!allowed.includes(category)) return `Category must be one of: ${allowed.join(', ')}`;
  if (date && isNaN(new Date(date).getTime())) return 'Invalid date';
  if (body.description && body.description.length > 200) return 'Description too long (max 200)';
  return null;
}

function buildFilter(req) {
  const { type, category, from, to, q } = req.query;
  const filter = { user: req.user._id };
  if (type) filter.type = type;
  if (category) filter.category = category;
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }
  if (q) filter.description = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  return filter;
}

// POST /api/transactions/sample -> fill an EMPTY account with demo data
router.post('/sample', async (req, res) => {
  const existing = await Transaction.countDocuments({ user: req.user._id });
  if (existing > 0) return res.status(409).json({ message: 'Your account already has data' });
  const counts = await loadDemoData(req.user._id);
  res.status(201).json({ message: 'Sample data loaded', ...counts });
});

// GET /api/transactions/meta  -> category lists
router.get('/meta', (_req, res) => res.json({ EXPENSE_CATEGORIES, INCOME_CATEGORIES }));

// GET /api/transactions/export  -> CSV download  (extra feature #1)
router.get('/export', async (req, res) => {
  const rows = await Transaction.find(buildFilter(req)).sort({ date: -1 });
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [
    'Date,Type,Category,Amount,Description',
    ...rows.map((r) =>
      [r.date.toISOString().slice(0, 10), r.type, r.category, r.amount, esc(r.description)].join(',')
    ),
  ].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"');
  res.send(csv);
});

// GET /api/transactions?page=1&limit=10&type=&category=&from=&to=&q=
router.get('/', async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
  const filter = buildFilter(req);
  const [items, total] = await Promise.all([
    Transaction.find(filter).sort({ date: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Transaction.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
});

// POST /api/transactions
router.post('/', async (req, res) => {
  const err = validate(req.body);
  if (err) return res.status(400).json({ message: err });
  const { type, amount, category, description, date } = req.body;
  const tx = await Transaction.create({
    user: req.user._id, type, amount: Number(amount), category, description, date: date || Date.now(),
  });
  res.status(201).json(tx);
});

// PUT /api/transactions/:id
router.put('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
  const err = validate(req.body);
  if (err) return res.status(400).json({ message: err });
  const { type, amount, category, description, date } = req.body;
  const tx = await Transaction.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { type, amount: Number(amount), category, description, date },
    { new: true, runValidators: true }
  );
  if (!tx) return res.status(404).json({ message: 'Transaction not found' });
  res.json(tx);
});

// DELETE /api/transactions/:id
router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
  const tx = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!tx) return res.status(404).json({ message: 'Transaction not found' });
  res.json({ message: 'Deleted' });
});

export default router;
