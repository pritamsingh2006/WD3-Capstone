import { useState, useEffect } from 'react';
import api, { errMsg } from '../api';

export const EXPENSE = ['Food', 'Transport', 'Rent', 'Utilities', 'Shopping', 'Health', 'Entertainment', 'Education', 'Travel', 'Other'];
export const INCOME = ['Salary', 'Freelance', 'Business', 'Investment', 'Gift', 'Other'];

const today = () => new Date().toISOString().slice(0, 10);
const blank = { type: 'expense', amount: '', category: 'Food', description: '', date: today() };

export default function TransactionForm({ editing, onSaved, onCancel }) {
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(editing ? { ...editing, date: editing.date.slice(0, 10), amount: String(editing.amount) } : blank);
    setError('');
  }, [editing]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const cats = form.type === 'income' ? INCOME : EXPENSE;

  const changeType = (t) => setForm((f) => ({ ...f, type: t, category: (t === 'income' ? INCOME : EXPENSE)[0] }));

  const submit = async (e) => {
    e.preventDefault();
    const amt = Number(form.amount);
    if (!amt || amt <= 0) return setError('Enter an amount greater than 0');
    if (!form.date) return setError('Pick a date');
    setSaving(true);
    setError('');
    try {
      const payload = { ...form, amount: amt };
      if (editing) await api.put(`/transactions/${editing._id}`, payload);
      else await api.post('/transactions', payload);
      setForm(blank);
      onSaved();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card form-grid" onSubmit={submit} noValidate>
      <h3 className="span-all">{editing ? 'Edit transaction' : 'Add transaction'}</h3>

      <div className="toggle span-all">
        <button type="button" className={form.type === 'expense' ? 'active exp' : ''} onClick={() => changeType('expense')}>Expense</button>
        <button type="button" className={form.type === 'income' ? 'active inc' : ''} onClick={() => changeType('income')}>Income</button>
      </div>

      <label>Amount
        <input type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => set('amount', e.target.value)} placeholder="0.00" />
      </label>
      <label>Category
        <select value={form.category} onChange={(e) => set('category', e.target.value)}>
          {cats.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label>Date
        <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
      </label>
      <label>Description
        <input maxLength={200} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Optional note" />
      </label>

      {error && <p className="error span-all">{error}</p>}
      <div className="span-all row">
        <button className="btn" disabled={saving}>{saving ? 'Saving…' : editing ? 'Update' : 'Add'}</button>
        {editing && <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
