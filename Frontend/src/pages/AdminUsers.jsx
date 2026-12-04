import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import client, { apiErrorMessage } from '../api/client';
import AdminLayout from '../components/AdminLayout';
import Icon from '../components/Icon';
import { initials } from '../utils/format';
import '../provider.css'; // cards, tables, badges, tabs
import '../admin.css';

const PAGE_SIZE = 10;
const AVATAR_COLORS = ['blue', 'teal', 'violet', 'orange'];

const ROLE_TABS = [
  { value: '', label: 'All' },
  { value: 'CUSTOMER', label: 'Customers' },
  { value: 'PROVIDER', label: 'Providers' },
  { value: 'ADMIN', label: 'Admins' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'disabled', label: 'Disabled' },
  { value: 'pending', label: 'Pending approval' },
];

const STATUS_BADGE = {
  active: { label: 'Active', tone: 'completed' },
  disabled: { label: 'Disabled', tone: 'cancelled' },
  pending: { label: 'Pending approval', tone: 'pending' },
};

// A provider who has not been approved yet is "pending", whatever the enabled flag says
const statusOf = (u) => (u.role === 'PROVIDER' && !u.approved ? 'pending' : u.enabled ? 'active' : 'disabled');

export default function AdminUsers() {
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [role, setRole] = useState('');
  // the bell and the dashboard link here as /admin/users?status=pending
  const [status, setStatus] = useState(searchParams.get('status') === 'pending' ? 'pending' : '');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const { data } = await client.get('/api/admin/users');
      setUsers(data);
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (user, request) => {
    setBusyId(user.id);
    setError('');
    try {
      await client.put(request);
      await load(true);
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const approve = (u) => act(u, `/api/admin/providers/${u.id}/approve`);
  const toggleEnabled = (u) => act(u, `/api/admin/users/${u.id}/${u.enabled ? 'disable' : 'enable'}`);

  const pendingCount = users.filter((u) => statusOf(u) === 'pending').length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter(
      (u) =>
        (!role || u.role === role) &&
        (!status || statusOf(u) === status) &&
        (!q || `${u.name} ${u.email} ${u.phone || ''}`.toLowerCase().includes(q)),
    );
  }, [users, role, status, query]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const from = filtered.length ? (current - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(current * PAGE_SIZE, filtered.length);

  // up to five page buttons around the current page
  const firstPage = Math.max(1, Math.min(current - 2, pages - 4));
  const pageButtons = Array.from({ length: Math.min(5, pages) }, (_, i) => firstPage + i);

  const changeRole = (value) => {
    setRole(value);
    setPage(1);
  };

  return (
    <AdminLayout>
      <div className="fm-dash">
        <div className="fm-page-header">
          <div>
            <h1>Users &amp; providers</h1>
            <p>Approve providers and manage accounts.</p>
          </div>
        </div>

        {error && (
          <div className="fm-alert-error" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => load()}>
              Try again
            </button>
          </div>
        )}

        {pendingCount > 0 && status !== 'pending' && (
          <div className="fm-alert-info" role="status">
            <span>
              {pendingCount} {pendingCount === 1 ? 'provider is' : 'providers are'} waiting for
              approval.
            </span>
            <button
              type="button"
              onClick={() => {
                setStatus('pending');
                setPage(1);
              }}
            >
              Show them
            </button>
          </div>
        )}

        <div className="fm-toolbar">
          <div className="fm-tabs" role="tablist" aria-label="Filter by role">
            {ROLE_TABS.map((t) => (
              <button
                type="button"
                role="tab"
                aria-selected={role === t.value}
                className={role === t.value ? 'fm-active' : ''}
                key={t.label}
                onClick={() => changeRole(t.value)}
              >
                {t.label}
                <span>{t.value ? users.filter((u) => u.role === t.value).length : users.length}</span>
              </button>
            ))}
          </div>
        </div>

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
                placeholder="Search name, email or phone..."
                aria-label="Search users"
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
          </div>

          {!loading && shown.length === 0 ? (
            <p className="fm-table-empty">
              {users.length === 0 ? 'No users yet.' : 'No users match your search or filters.'}
            </p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Contact</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? [0, 1, 2, 3].map((i) => (
                      <tr className="fm-skeleton-row" key={i}>
                        <td colSpan={5}>
                          <div className="fm-skeleton-block" style={{ height: 30 }} />
                        </td>
                      </tr>
                    ))
                  : shown.map((u) => {
                      const state = statusOf(u);
                      const badge = STATUS_BADGE[state];
                      const busy = busyId === u.id;
                      return (
                        <tr key={u.id}>
                          <td>
                            <div className="fm-table-person">
                              <span
                                className={`fm-avatar fm-avatar-sm fm-avatar-${AVATAR_COLORS[u.id % AVATAR_COLORS.length]}`}
                              >
                                {initials(u.name)}
                              </span>
                              <b>{u.name}</b>
                            </div>
                          </td>
                          <td>
                            {u.email}
                            {u.phone && <small>{u.phone}</small>}
                          </td>
                          <td>
                            <span className="fm-badge fm-badge-role">{u.role.toLowerCase()}</span>
                          </td>
                          <td>
                            <span className={`fm-badge fm-badge-${badge.tone}`}>{badge.label}</span>
                          </td>
                          <td>
                            <div className="fm-table-buttons">
                              {state === 'pending' && (
                                <button
                                  type="button"
                                  className="fm-accept"
                                  disabled={busy}
                                  onClick={() => approve(u)}
                                >
                                  Approve
                                </button>
                              )}
                              {u.role !== 'ADMIN' && (
                                <button
                                  type="button"
                                  className={u.enabled ? 'fm-reject' : 'fm-accept'}
                                  disabled={busy}
                                  onClick={() => toggleEnabled(u)}
                                >
                                  {u.enabled ? 'Disable' : 'Enable'}
                                </button>
                              )}
                            </div>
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