import { useEffect, useState, useCallback } from 'react';
import api, { errMsg } from '../api';
import { fmt } from './Dashboard.jsx';

const thisMonth = () => new Date().toISOString().slice(0, 7);

export default function Budgets() {
  const [month, setMonth] = useState(thisMonth());
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('');
  const [limit, setLimit] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/budgets', { params: { month } })
      .then((r) => {
        setItems(r.data.items);
        setCategories(r.data.categories);
        setCategory((c) => c || r.data.categories[0]);
        setError('');
      })
      .catch((e) => setError(errMsg(e)));
  }, [month]);

  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    if (!Number(limit) || Number(limit) < 1) return setError('Enter a budget limit of at least 1');
    try {
      await api.put('/budgets', { month, category, limit: Number(limit) });
      setLimit('');
      load();
    } catch (err) { setError(errMsg(err)); }
  };

  const remove = async (id) => {
    try { await api.delete(`/budgets/${id}`); load(); } catch (e) { setError(errMsg(e)); }
  };

  return (
    <>
      <div className="page-head">
        <h2>Monthly budgets</h2>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </div>

      <form className="card form-grid" onSubmit={save} noValidate>
        <h3 className="span-all">Set a budget</h3>
        <label>Category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Monthly limit (₹)
          <input type="number" min="1" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="e.g. 5000" />
        </label>
        {error && <p className="error span-all">{error}</p>}
        <div className="span-all"><button className="btn">Save budget</button></div>
      </form>

      <div className="card">
        {items.length === 0 ? <p className="muted">No budgets for this month yet.</p> : items.map((b) => (
          <div key={b._id} className="budget">
            <div className="budget-top">
              <b>{b.category}</b>
              <span>
                {fmt(b.spent)} / {fmt(b.limit)}{' '}
                <button className="link danger" onClick={() => remove(b._id)}>Remove</button>
              </span>
            </div>
            <div className="bar"><div className={`fill ${b.status}`} style={{ width: `${Math.min(b.percent, 100)}%` }} /></div>
            <small className={b.status === 'exceeded' ? 'exp' : 'muted'}>
              {b.status === 'exceeded' ? `Over by ${fmt(-b.remaining)}` : `${fmt(b.remaining)} left`} · {b.percent}% used
            </small>
          </div>
        ))}
      </div>
    </>
  );
}
