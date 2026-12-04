import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import client, { apiErrorMessage } from '../api/client';
import AdminLayout from '../components/AdminLayout';
import Icon from '../components/Icon';
import StatusBadge from '../components/StatusBadge';
import '../provider.css'; // cards, metrics, tables, badges
import '../admin.css';

const RANGE_OPTIONS = [3, 7, 12]; // months shown in the chart
const DONUT_COLORS = ['#2563eb', '#14b8a6', '#8b5cf6', '#f59e0b', '#cbd5e1'];
const CHART_W = 600;
const CHART_H = 190;

// The last `count` months, oldest first
function lastMonths(count) {
  const now = new Date();
  const months = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('en-US', { month: 'short' }),
    });
  }
  return months;
}

// Smooth line through the points (an S-curve between each pair)
function linePath(values) {
  const max = Math.max(...values, 1);
  const x = (i) => (values.length === 1 ? CHART_W / 2 : (i * CHART_W) / (values.length - 1));
  const y = (v) => CHART_H - 20 - (v / max) * 130;
  let d = `M${x(0)} ${y(values[0])}`;
  for (let i = 1; i < values.length; i += 1) {
    const mid = (x(i - 1) + x(i)) / 2;
    d += ` C${mid} ${y(values[i - 1])} ${mid} ${y(values[i])} ${x(i)} ${y(values[i])}`;
  }
  return d;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [range, setRange] = useState(7);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, b, sv] = await Promise.all([
        client.get('/api/admin/dashboard'),
        client.get('/api/admin/bookings'),
        // only used for prices and categories, so a failure here is fine
        client.get('/api/services').catch(() => ({ data: [] })),
      ]);
      setStats(s.data);
      setBookings([...b.data].sort((x, y) => y.id - x.id));
      setServices(sv.data);
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const serviceOf = useMemo(() => new Map(services.map((s) => [s.id, s])), [services]);

  // bookings per month for the chart
  const months = useMemo(() => lastMonths(range), [range]);
  const monthCounts = useMemo(
    () =>
      months.map((m) => bookings.filter((b) => (b.bookingDate || '').startsWith(m.key)).length),
    [months, bookings],
  );

  // bookings per category: the four biggest, the rest together as "Other"
  const categories = useMemo(() => {
    const counts = {};
    bookings.forEach((b) => {
      const name = serviceOf.get(b.serviceId)?.category || 'Other';
      counts[name] = (counts[name] || 0) + 1;
    });
    const sorted = Object.entries(counts)
      .filter(([name]) => name !== 'Other')
      .sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 4);
    const other =
      (counts.Other || 0) + sorted.slice(4).reduce((sum, [, n]) => sum + n, 0);
    return other ? [...top, ['Other', other]] : top;
  }, [bookings, serviceOf]);

  const donut = useMemo(() => {
    const total = categories.reduce((sum, [, n]) => sum + n, 0);
    if (!total) return { total: 0, gradient: '' };
    let acc = 0;
    const stops = categories.map(([, n], i) => {
      const start = (acc / total) * 100;
      acc += n;
      return `${DONUT_COLORS[i]} ${start}% ${(acc / total) * 100}%`;
    });
    return { total, gradient: `conic-gradient(${stops.join(', ')})` };
  }, [categories]);

  const dash = loading ? '…' : '—';
  const completionRate =
    stats && stats.totalBookings ? Math.round((stats.completedBookings / stats.totalBookings) * 100) : 0;
  const pending = stats?.pendingProviderApprovals || 0;
  const recent = bookings.slice(0, 5);
  const path = linePath(monthCounts);

  return (
    <AdminLayout>
      <div className="fm-dash">
        <div className="fm-page-header">
          <div>
            <span>Platform overview</span>
            <h1>Admin dashboard</h1>
            <p>Monitor performance and manage the FixMate marketplace.</p>
          </div>
        </div>

        {error && (
          <div className="fm-alert-error" role="alert">
            <span>{error}</span>
            <button type="button" onClick={load}>
              Try again
            </button>
          </div>
        )}

        {pending > 0 && (
          <div className="fm-alert-info" role="status">
            <span>
              {pending} {pending === 1 ? 'provider is' : 'providers are'} waiting for approval.
            </span>
            <Link to="/admin/users?status=pending">Review them</Link>
          </div>
        )}

        <div className="fm-metric-grid">
          <div className="fm-metric fm-card">
            <div className="fm-metric-icon fm-tone-blue">
              <Icon name="users" />
            </div>
            <div>
              <span>Total customers</span>
              <h3>{stats ? stats.totalCustomers : dash}</h3>
              <small>{stats ? `${stats.totalUsers} users in total` : ' '}</small>
            </div>
          </div>

          <div className="fm-metric fm-card">
            <div className="fm-metric-icon fm-tone-violet">
              <Icon name="briefcase" />
            </div>
            <div>
              <span>Providers</span>
              <h3>{stats ? stats.totalProviders : dash}</h3>
              <small>
                {stats
                  ? pending > 0
                    ? `${pending} awaiting approval`
                    : `${stats.totalServices} services listed`
                  : ' '}
              </small>
            </div>
          </div>

          <div className="fm-metric fm-card">
            <div className="fm-metric-icon fm-tone-green">
              <Icon name="calendar" />
            </div>
            <div>
              <span>Total bookings</span>
              <h3>{stats ? stats.totalBookings : dash}</h3>
              <small>{stats ? `${stats.pendingBookings} pending` : ' '}</small>
            </div>
          </div>

          <div className="fm-metric fm-card">
            <div className="fm-metric-icon fm-tone-orange">
              <Icon name="check" />
            </div>
            <div>
              <span>Completed bookings</span>
              <h3>{stats ? stats.completedBookings : dash}</h3>
              <small>{stats ? `${completionRate}% of all bookings` : ' '}</small>
            </div>
          </div>
        </div>

        <div className="fm-dashboard-grid fm-admin-grid">
          <div className="fm-card fm-chart-card">
            <div className="fm-card-heading">
              <div>
                <h3>Booking activity</h3>
                <p>Bookings per month, by booking date</p>
              </div>
              <select
                value={range}
                onChange={(e) => setRange(Number(e.target.value))}
                aria-label="Chart period"
              >
                {RANGE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    Last {n} months
                  </option>
                ))}
              </select>
            </div>
            <div className="fm-line-chart" role="img" aria-label="Bookings per month">
              <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} preserveAspectRatio="none">
                <defs>
                  <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#2563eb" stopOpacity=".22" />
                    <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path className="fm-area" d={`${path} L${CHART_W} ${CHART_H} L0 ${CHART_H}Z`} />
                <path className="fm-line" d={path} />
              </svg>
              <div>
                {months.map((m, i) => (
                  <span key={m.key}>
                    {m.label}
                    <b>{monthCounts[i]}</b>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="fm-card fm-category-chart">
            <div className="fm-card-heading">
              <div>
                <h3>Bookings by category</h3>
                <p>All bookings so far</p>
              </div>
            </div>
            {donut.total === 0 ? (
              <p className="fm-category-empty">{loading ? 'Loading…' : 'No bookings yet.'}</p>
            ) : (
              <>
                <div className="fm-donut" style={{ background: donut.gradient }}>
                  <div>
                    <b>{donut.total}</b>
                    <span>Total</span>
                  </div>
                </div>
                <ul>
                  {categories.map(([name, count], i) => (
                    <li key={name}>
                      <i style={{ background: DONUT_COLORS[i] }} />
                      <span>{name}</span>
                      <b>{Math.round((count / donut.total) * 100)}%</b>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>

        <div className="fm-card fm-table-card">
          <div className="fm-card-heading fm-table-heading">
            <div>
              <h3>Recent bookings</h3>
              <p>Latest activity across the platform</p>
            </div>
            <Link to="/admin/bookings">View all</Link>
          </div>
          {!loading && recent.length === 0 ? (
            <p className="fm-table-empty">No bookings on the platform yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Provider</th>
                  <th>Service</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? [0, 1, 2].map((i) => (
                      <tr className="fm-skeleton-row" key={i}>
                        <td colSpan={6}>
                          <div className="fm-skeleton-block" style={{ height: 26 }} />
                        </td>
                      </tr>
                    ))
                  : recent.map((b) => {
                      const price = serviceOf.get(b.serviceId)?.price;
                      return (
                        <tr key={b.id}>
                          <td>
                            <b>#FM-{String(b.id).padStart(4, '0')}</b>
                          </td>
                          <td>{b.customerName}</td>
                          <td>{b.providerName}</td>
                          <td>{b.serviceName}</td>
                          <td>
                            <b>{price != null ? `LKR ${Number(price).toLocaleString()}` : '—'}</b>
                          </td>
                          <td>
                            <StatusBadge status={b.status} />
                          </td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}