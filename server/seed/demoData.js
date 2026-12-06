import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';

export const DEMO_EMAIL = 'demo@fintrack.app';
export const DEMO_PASSWORD = 'demo1234';

// Small deterministic PRNG so demo data looks the same every time
function rng(seed) {
  let s = seed;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}
const ym = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/** Pure function: builds 6 months of realistic transactions + budgets for the last 2 months. */
export function buildDemoData(userId, now = new Date()) {
  const r = rng(42);
  const pick = (a, b) => Math.round(a + r() * (b - a));
  const one = (arr) => arr[Math.floor(r() * arr.length)];
  const transactions = [];
  const spent = {}; // spent[month][category]

  for (let i = 5; i >= 0; i--) {
    const first = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = ym(first);
    const isCurrent = i === 0;
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const lastDay = isCurrent ? now.getDate() : daysInMonth;
    spent[key] = {};

    // For the current month, squeeze the whole month's activity into the days that have passed
    const dayOf = (d) => (isCurrent ? Math.max(1, Math.round((d * lastDay) / 31)) : Math.min(d, daysInMonth));
    const add = (day, type, category, amount, description) => {
      transactions.push({
        user: userId, type, category, amount, description,
        date: new Date(first.getFullYear(), first.getMonth(), dayOf(day), 12),
      });
      if (type === 'expense') spent[key][category] = (spent[key][category] || 0) + amount;
    };

    // Income
    add(1, 'income', 'Salary', 65000, 'Monthly salary');
    if (i % 2 === 0) add(12, 'income', 'Freelance', pick(6000, 14000), 'Freelance project payment');
    if (i === 3) add(20, 'income', 'Investment', pick(2000, 4000), 'Mutual fund dividend');

    // Fixed expenses
    add(2, 'expense', 'Rent', 18000, 'House rent');
    add(5, 'expense', 'Utilities', pick(1800, 2600), 'Electricity & internet bill');

    // Variable expenses
    [3, 7, 11, 15, 20, 26].forEach((d) =>
      add(d, 'expense', 'Food', pick(600, 1300), one(['Groceries', 'Restaurant dinner', 'Swiggy order', 'Weekly vegetables', 'Cafe']))
    );
    [4, 10, 17, 24].forEach((d) =>
      add(d, 'expense', 'Transport', pick(300, 900), one(['Fuel', 'Metro recharge', 'Cab ride', 'Auto fare']))
    );
    [9, 22].forEach((d) =>
      add(d, 'expense', 'Shopping', pick(1500, 3500), one(['Clothes', 'Amazon order', 'Home essentials', 'Shoes']))
    );
    [14, 28].forEach((d) =>
      add(d, 'expense', 'Entertainment', pick(500, 1200), one(['Movie night', 'OTT subscription', 'Concert', 'Gaming']))
    );
    if (i % 3 === 1) add(18, 'expense', 'Health', pick(800, 2000), 'Doctor consultation & medicines');
    if (i === 2) add(8, 'expense', 'Education', 4500, 'Online course fee');
    if (i === 4) add(16, 'expense', 'Travel', 6500, 'Weekend trip');
  }

  // Budgets for this month and last month, tuned so the demo shows OK / warning / exceeded states
  const budgets = [];
  for (const i of [1, 0]) {
    const key = ym(new Date(now.getFullYear(), now.getMonth() - i, 1));
    const s = spent[key];
    const round500 = (n, fn) => Math.max(500, fn(n / 500) * 500);
    budgets.push(
      { category: 'Food', limit: round500(s.Food * 1.15, Math.ceil) },          // ~85%  -> warning
      { category: 'Shopping', limit: round500(s.Shopping * 0.8, Math.floor) },   // >100% -> exceeded
      { category: 'Transport', limit: round500(s.Transport * 1.6, Math.ceil) },  // ok
      { category: 'Entertainment', limit: round500(s.Entertainment * 1.6, Math.ceil) },
      { category: 'Utilities', limit: round500(s.Utilities * 1.5, Math.ceil) },
      { category: 'Rent', limit: 25000 }
    );
    budgets.slice(-6).forEach((b) => ((b.month = key), (b.user = userId)));
  }

  return { transactions, budgets };
}

/** Inserts demo data for a user (does not delete anything). */
export async function loadDemoData(userId) {
  const { transactions, budgets } = buildDemoData(userId);
  await Transaction.insertMany(transactions);
  await Budget.insertMany(budgets);
  return { transactions: transactions.length, budgets: budgets.length };
}

/** Deletes a user's transactions and budgets, then loads fresh demo data. */
export async function resetDemoData(userId) {
  await Promise.all([Transaction.deleteMany({ user: userId }), Budget.deleteMany({ user: userId })]);
  return loadDemoData(userId);
}
