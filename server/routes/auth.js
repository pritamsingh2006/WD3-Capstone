import { Router } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { resetDemoData, DEMO_EMAIL, DEMO_PASSWORD } from '../seed/demoData.js';

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, currency: u.currency });

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || name.trim().length < 2) return res.status(400).json({ message: 'Name must be at least 2 characters' });
  if (!email || !EMAIL_RE.test(email)) return res.status(400).json({ message: 'Enter a valid email' });
  if (!password || password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) return res.status(409).json({ message: 'Email already registered' });

  const user = await User.create({ name, email, password });
  res.status(201).json({ token: sign(user._id), user: publicUser(user) });
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  res.json({ token: sign(user._id), user: publicUser(user) });
});

// POST /api/auth/demo-login  -> one-click demo account, reset to fresh sample data each time
router.post('/demo-login', async (_req, res) => {
  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) user = await User.create({ name: 'Demo User', email: DEMO_EMAIL, password: DEMO_PASSWORD });
  await resetDemoData(user._id);
  res.json({ token: sign(user._id), user: publicUser(user) });
});

// GET /api/auth/me
router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

// PUT /api/auth/me  (update profile)
router.put('/me', protect, async (req, res) => {
  const { name, currency } = req.body;
  if (name !== undefined) {
    if (name.trim().length < 2) return res.status(400).json({ message: 'Name must be at least 2 characters' });
    req.user.name = name;
  }
  if (currency) req.user.currency = currency;
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

export default router;
