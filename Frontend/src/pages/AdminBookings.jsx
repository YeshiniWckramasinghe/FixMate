import { useCallback, useEffect, useMemo, useState } from 'react';
import client, { apiErrorMessage } from '../api/client';
import AdminLayout from '../components/AdminLayout';
import Icon from '../components/Icon';
import StatusBadge from '../components/StatusBadge';
import '../provider.css'; // cards, tables, badges
import '../admin.css';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'REJECTED', label: 'Declined' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

// "14:30:00" -> "2:30 PM"
function time12(value = '') {
  const [h, m] = value.split(':');
  const hour = Number(h);
  if (Number.isNaN(hour)) return '';
  return `${hour % 12 || 12}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
}

// "2026-06-18" -> "18 Jun" (the year is added when it is not the current year)
function dayMonth(value) {
  const date = new Date(`${value}T00:00:00`);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

const bookingRef = (b) => `#FM-${String(b.id).padStart(4, '0')}`;

// One CSV cell. Text starting with = + - or @ is made harmless so a spreadsheet won't run it.
function csvCell(value) {
  let text = String(value ?? '');
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [b, s] = await Promise.all([
        client.get('/api/admin/bookings'),
        // only used to show the amount, so a failure here is fine
        client.get('/api/services').catch(() => ({ data: [] })),
      ]);
      setBookings([...b.data].sort((x, y) => y.id - x.id));
      setServices(s.data);
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const priceOf = useMemo(() => new Map(services.map((s) => [s.id, Number(s.price)])), [services]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    return bookings.filter(
      (b) =>
        (!status || b.status === status) &&
        (!date || b.bookingDate === date) &&
        (!q ||
          `${bookingRef(b)} ${b.id} ${b.customerName} ${b.providerName} ${b.serviceName}`
            .toLowerCase()
            .replace('#', '')
            .includes(q)),
    );
  }, [bookings, query, status, date]);

  const filtersOn = Boolean(query || status || date);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const from = filtered.length ? (current - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(current * PAGE_SIZE, filtered.length);
  const firstPage = Math.max(1, Math.min(current - 2, pages - 4));
  const pageButtons = Array.from({ length: Math.min(5, pages) }, (_, i) => firstPage + i);

  const clearFilters = () => {
    setQuery('');
    setStatus('');
    setDate('');
    setPage(1);
  };

  // Download what is currently listed (all pages, not just the visible one)
  const exportCsv = () => {
    const header = ['Booking', 'Customer', 'Provider', 'Service', 'Date', 'Time', 'Address', 'Notes', 'Amount (LKR)', 'Status'];
    const rows = filtered.map((b) => [
      bookingRef(b),
      b.customerName,
      b.providerName,
      b.serviceName,
      b.bookingDate,
      (b.bookingTime || '').slice(0, 5),
      b.address,
      b.notes,
      priceOf.get(b.serviceId) ?? '',
      b.status,
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fixmate-bookings-${new Date().toLocaleDateString('en-CA')}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout>
      <div className="fm-dash">
        <div className="fm-page-header">
          <div>
            <h1>Booking management</h1>
            <p>Monitor all bookings across the platform.</p>
          </div>
          <button
            type="button"
            className="fm-btn fm-btn-secondary"
            onClick={exportCsv}
            disabled={loading || filtered.length === 0}
          >
            <Icon name="chart" size={16} /> Export CSV
          </button>
        </div>

        {error && (
          <div className="fm-alert-error" role="alert">
            <span>{error}</span>
            <button type="button" onClick={load}>
              Try again
            </button>
          </div>
        )}

        <div className="fm-card fm-table-card">
          <div className="fm-table-toolbar">
            <div className="fm-main-search">
              <Icon name="search" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search booking ID, customer, provider..."
                aria-label="Search bookings"
              />
            </div>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={date}
              aria-label="Filter by date"
              onChange={(e) => {
                setDate(e.target.value);
                setPage(1);
              }}
            />
            {filtersOn && (
              <button type="button" className="fm-btn fm-btn-ghost" onClick={clearFilters}>
                Clear
              </button>
            )}
          </div>

          {!loading && shown.length === 0 ? (
            <p className="fm-table-empty">
              {bookings.length === 0
                ? 'No bookings on the platform yet.'
                : 'No bookings match your search or filters.'}
            </p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Provider</th>
                  <th>Service</th>
                  <th>Date &amp; time</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? [0, 1, 2, 3].map((i) => (
                      <tr className="fm-skeleton-row" key={i}>
                        <td colSpan={7}>
                          <div className="fm-skeleton-block" style={{ height: 26 }} />
                        </td>
                      </tr>
                    ))
                  : shown.map((b) => {
                      const price = priceOf.get(b.serviceId);
                      return (
                        <tr key={b.id}>
                          <td>
                            <b>{bookingRef(b)}</b>
                          </td>
                          <td>{b.customerName}</td>
                          <td>{b.providerName}</td>
                          <td>{b.serviceName}</td>
                          <td>
                            {dayMonth(b.bookingDate)} · {time12(b.bookingTime)}
                          </td>
                          <td>
                            <b>{price != null ? `LKR ${price.toLocaleString()}` : '—'}</b>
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

          {!loading && filtered.length > 0 && (
            <div className="fm-pagination">
              <span>
                Showing {from}–{to} of {filtered.length}
              </span>
              {pages > 1 && (
                <div>
                  <button
                    type="button"
                    aria-label="Previous page"
                    disabled={current === 1}
                    onClick={() => setPage(current - 1)}
                  >
                    ‹
                  </button>
                  {pageButtons.map((n) => (
                    <button
                      type="button"
                      key={n}
                      className={n === current ? 'fm-active' : ''}
                      aria-current={n === current ? 'page' : undefined}
                      onClick={() => setPage(n)}
                    >
                      {n}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-label="Next page"
                    disabled={current === pages}
                    onClick={() => setPage(current + 1)}
                  >
                    ›
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}