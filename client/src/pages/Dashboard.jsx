import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Legend, CartesianGrid } from 'recharts';
import api, { errMsg } from '../api';

const COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b'];
export const fmt = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const thisMonth = () => new Date().toISOString().slice(0, 7);
const monthLabel = (m) => new Date(m + '-01').toLocaleString('en', { month: 'short' });

export default function Dashboard() {
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    Promise.all([api.get('/analytics/summary', { params: { month } }), api.get('/budgets', { params: { month } })])
      .then(([s, b]) => {
        setData(s.data);
        setAlerts(b.data.items.filter((x) => x.status !== 'ok'));
      })
      .catch((e) => setError(errMsg(e)));
  }, [month]);

  useEffect(() => { load(); }, [load]);

  const loadSample = async () => {
    try {
      await api.post('/transactions/sample');
      load();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;

  const trend = data.trend.map((t) => ({ ...t, label: monthLabel(t.month) }));

  return (
    <>
      <div className="page-head">
        <h2>Dashboard</h2>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </div>

      {alerts.length > 0 && (
        <div className="alerts">
          {alerts.map((a) => (
            <div key={a._id} className={`alert ${a.status}`}>
              {a.status === 'exceeded' ? '🚨' : '⚠️'} <b>{a.category}</b>:{' '}
              {a.status === 'exceeded'
                ? `over budget by ${fmt(-a.remaining)}`
                : `${a.percent}% of budget used (${fmt(a.remaining)} left)`}
            </div>
          ))}
        </div>
      )}

      <div className="stats">
        <div className="card stat"><span>Income</span><b className="inc">{fmt(data.income)}</b></div>
        <div className="card stat"><span>Expenses</span><b className="exp">{fmt(data.expense)}</b></div>
        <div className="card stat"><span>Balance</span><b className={data.balance >= 0 ? 'inc' : 'exp'}>{fmt(data.balance)}</b></div>
        <div className="card stat"><span>Savings rate</span><b>{data.savingsRate}%</b></div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Spending by category</h3>
          {data.byCategory.length === 0 ? <p className="muted">No expenses this month.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={data.byCategory} dataKey="total" nameKey="category" innerRadius={55} outerRadius={95} paddingAngle={2}>
                  {data.byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => fmt(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="card">
          <h3>Last 6 months</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" />
              <YAxis width={55} />
              <Tooltip formatter={(v) => fmt(v)} />
              <Legend />
              <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="page-head"><h3>Recent transactions</h3><Link to="/transactions">View all →</Link></div>
        {data.recent.length === 0 ? (
          <div className="empty">
            <p className="muted">Nothing here yet. <Link to="/transactions">Add your first transaction</Link> or explore with sample data.</p>
            <button className="btn" onClick={loadSample}>✨ Load sample data</button>
          </div>
        ) : (
          <ul className="list">
            {data.recent.map((t) => (
              <li key={t._id}>
                <div><b>{t.category}</b><small className="muted"> {t.description}</small></div>
                <div className="right">
                  <span className={t.type === 'income' ? 'inc' : 'exp'}>{t.type === 'income' ? '+' : '-'}{fmt(t.amount)}</span>
                  <small className="muted">{new Date(t.date).toLocaleDateString()}</small>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
