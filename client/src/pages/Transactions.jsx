import { useEffect, useState, useCallback } from 'react';
import api, { errMsg } from '../api';
import TransactionForm, { EXPENSE, INCOME } from '../components/TransactionForm.jsx';
import { fmt } from './Dashboard.jsx';

const emptyFilters = { type: '', category: '', from: '', to: '', q: '' };

export default function Transactions() {
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const params = useCallback(() => {
    const p = { page, limit: 8 };
    Object.entries(filters).forEach(([k, v]) => v && (p[k] = v));
    return p;
  }, [filters, page]);

  const load = useCallback(() => {
    setLoading(true);
    api.get('/transactions', { params: params() })
      .then((r) => { setData(r.data); setError(''); })
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false));
  }, [params]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (k, v) => { setPage(1); setFilters((f) => ({ ...f, [k]: v })); };

  const remove = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    try { await api.delete(`/transactions/${id}`); load(); } catch (e) { setError(errMsg(e)); }
  };

  const exportCsv = async () => {
    try {
      const p = params(); delete p.page; delete p.limit;
      const res = await api.get('/transactions/export', { params: p, responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url; a.download = 'transactions.csv'; a.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(errMsg(e)); }
  };

  const allCats = [...new Set([...EXPENSE, ...INCOME])];

  return (
    <>
      <div className="page-head"><h2>Transactions</h2></div>
      <TransactionForm editing={editing} onSaved={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />

      <div className="card">
        <div className="filters">
          <input placeholder="Search description…" value={filters.q} onChange={(e) => setFilter('q', e.target.value)} />
          <select value={filters.type} onChange={(e) => setFilter('type', e.target.value)}>
            <option value="">All types</option><option value="income">Income</option><option value="expense">Expense</option>
          </select>
          <select value={filters.category} onChange={(e) => setFilter('category', e.target.value)}>
            <option value="">All categories</option>
            {allCats.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input type="date" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} title="From" />
          <input type="date" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} title="To" />
          <button className="btn btn-ghost" onClick={() => { setFilters(emptyFilters); setPage(1); }}>Reset</button>
          <button className="btn btn-outline" onClick={exportCsv}>⬇ Export CSV</button>
        </div>

        {error && <p className="error">{error}</p>}
        {loading ? <p className="muted">Loading…</p> : data.items.length === 0 ? <p className="muted">No transactions found.</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Category</th><th>Description</th><th className="right">Amount</th><th></th></tr></thead>
              <tbody>
                {data.items.map((t) => (
                  <tr key={t._id}>
                    <td>{new Date(t.date).toLocaleDateString()}</td>
                    <td><span className={`pill ${t.type}`}>{t.category}</span></td>
                    <td>{t.description || <span className="muted">—</span>}</td>
                    <td className={`right ${t.type === 'income' ? 'inc' : 'exp'}`}>{t.type === 'income' ? '+' : '-'}{fmt(t.amount)}</td>
                    <td className="right actions">
                      <button className="link" onClick={() => { setEditing(t); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
                      <button className="link danger" onClick={() => remove(t._id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pager">
          <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
          <span className="muted">Page {data.page} of {data.pages} · {data.total} total</span>
          <button className="btn btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      </div>
    </>
  );
}
