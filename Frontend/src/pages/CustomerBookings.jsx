import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import client, { apiErrorMessage } from '../api/client';
import CustomerLayout from '../components/CustomerLayout';
import Dialog from '../components/Dialog';
import Icon from '../components/Icon';
import StatusBadge from '../components/StatusBadge';
import { initials } from '../utils/format';
import '../provider.css'; // tabs + status badges
import '../bookings.css';

// Tabs above the list (the same three the Figma design has)
const TABS = [
  { label: 'Upcoming', match: (b) => b.status === 'PENDING' || b.status === 'ACCEPTED' },
  { label: 'Completed', match: (b) => b.status === 'COMPLETED' },
  { label: 'Cancelled', match: (b) => b.status === 'CANCELLED' || b.status === 'REJECTED' },
];

const STAGES = ['Pending', 'Accepted', 'Completed'];
const REACHED = { PENDING: 0, ACCEPTED: 1, COMPLETED: 2 };

// "14:30:00" -> "2:30 PM"
function time12(value = '') {
  const [h, m] = value.split(':');
  const hour = Number(h);
  if (Number.isNaN(hour)) return '';
  return `${hour % 12 || 12}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
}

const dateOf = (iso) => new Date(`${iso}T00:00:00`);

// Where a booking is on its way from request to completion
function Track({ status }) {
  if (status === 'REJECTED' || status === 'CANCELLED') {
    return (
      <p className="fm-status-closed">
        {status === 'REJECTED' ? 'The provider declined this request.' : 'This booking was cancelled.'}
      </p>
    );
  }
  const reached = REACHED[status] ?? 0;
  const finished = status === 'COMPLETED';
  return (
    <div className="fm-status-track" aria-label={`Progress: ${STAGES[reached]}`}>
      {STAGES.map((stage, i) => {
        const done = i < reached || finished || i === reached;
        return (
          <div
            key={stage}
            className={`${i < reached || finished ? 'fm-done' : ''} ${
              i === reached && !finished ? 'fm-current' : ''
            }`}
          >
            <i className={done ? 'fm-done' : ''}>{done ? <Icon name="check" size={12} /> : i + 1}</i>
            <span>{stage}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function CustomerBookings() {
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Upcoming');
  const [busyId, setBusyId] = useState(null);

  const [reviewing, setReviewing] = useState(null); // booking being reviewed
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  // Reviews made in this session. The list endpoint doesn't say which bookings are reviewed yet.
  const [reviewedIds, setReviewedIds] = useState(new Set());

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [b, s] = await Promise.all([
        client.get('/api/bookings/my'),
        // only used to show the price and the provider's rating, so a failure here is fine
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

  const serviceOf = useMemo(() => new Map(services.map((s) => [s.id, s])), [services]);

  const cancelBooking = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await client.delete(`/api/bookings/${id}`);
      await load(true);
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const openReview = (booking) => {
    setReviewing(booking);
    setRating(5);
    setComment('');
    setReviewError('');
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setBusyId(reviewing.id);
    setReviewError('');
    try {
      await client.post('/api/reviews', { bookingId: reviewing.id, rating, comment });
      setReviewedIds(new Set([...reviewedIds, reviewing.id]));
      setReviewing(null);
    } catch (err) {
      const message = apiErrorMessage(err);
      if (/already been reviewed/i.test(message)) {
        setReviewedIds(new Set([...reviewedIds, reviewing.id]));
        setReviewing(null);
      } else {
        setReviewError(message);
      }
    } finally {
      setBusyId(null);
    }
  };

  const activeTab = TABS.find((t) => t.label === tab) || TABS[0];
  const visible = bookings.filter(activeTab.match);

  return (
    <CustomerLayout>
      <div className="fm-dash fm-bookings">
        <div className="fm-page-header">
          <div>
            <h1>My bookings</h1>
            <p>Track upcoming services and review your booking history.</p>
          </div>
          <Link to="/services" className="fm-btn fm-btn-primary">
            Book a service
          </Link>
        </div>

        {error && (
          <div className="fm-alert-error" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => load()}>
              Try again
            </button>
          </div>
        )}

        <div className="fm-toolbar">
          <div className="fm-tabs" role="tablist" aria-label="Filter bookings">
            {TABS.map((t) => (
              <button
                type="button"
                role="tab"
                aria-selected={tab === t.label}
                className={tab === t.label ? 'fm-active' : ''}
                key={t.label}
                onClick={() => setTab(t.label)}
              >
                {t.label}
                <span>{bookings.filter(t.match).length}</span>
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="fm-booking-cards" aria-busy="true" aria-label="Loading bookings">
            <div className="fm-booking-skeleton" />
            <div className="fm-booking-skeleton" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="fm-empty-state">
            <span>
              <Icon name="calendar" size={30} />
            </span>
            <h3>No bookings yet</h3>
            <p>When you book a service, you can follow it here from request to completion.</p>
            <Link to="/services" className="fm-btn fm-btn-primary">
              Find a technician
            </Link>
          </div>
        ) : visible.length === 0 ? (
          <div className="fm-empty-state">
            <span>
              <Icon name="calendar" size={30} />
            </span>
            <h3>{tab} bookings</h3>
            <p>Your {tab.toLowerCase()} bookings will appear here.</p>
          </div>
        ) : (
          <div className="fm-booking-cards">
            {visible.map((b) => {
              const date = dateOf(b.bookingDate);
              const service = serviceOf.get(b.serviceId);
              return (
                <article className="fm-booking-card" key={b.id}>
                  <div className="fm-booking-card-head">
                    <div>
                      <span>Booking #FM-{String(b.id).padStart(4, '0')}</span>
                      <StatusBadge status={b.status} />
                    </div>
                    {b.createdAt && (
                      <small>
                        Booked on{' '}
                        {new Date(b.createdAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </small>
                    )}
                  </div>

                  <div className="fm-booking-body">
                    <div className="fm-date-tile">
                      <b>{date.getDate()}</b>
                      <span>{date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}</span>
                    </div>

                    <div className="fm-booking-service">
                      <h3>{b.serviceName}</h3>
                      <p>
                        <Icon name="clock" size={15} />
                        {date.toLocaleDateString('en-GB', { weekday: 'long' })}, {time12(b.bookingTime)}
                      </p>
                      <p>
                        <Icon name="pin" size={15} />
                        {b.address || 'No address given'}
                      </p>
                    </div>

                    <div className="fm-booking-person">
                      <span className="fm-avatar fm-avatar-sm fm-avatar-blue">
                        {initials(b.providerName)}
                      </span>
                      <div>
                        <b>{b.providerName}</b>
                        {service?.category && <small>{service.category}</small>}
                        {service?.reviewCount > 0 && (
                          <span className="fm-stars">
                            <Icon name="star" size={13} /> <b>{service.averageRating.toFixed(1)}</b>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="fm-booking-price">
                      <small>Price</small>
                      <b>{service ? `LKR ${Number(service.price).toLocaleString()}` : '—'}</b>
                    </div>
                  </div>

                  <Track status={b.status} />

                  {(b.status === 'PENDING' || b.status === 'COMPLETED') && (
                    <div className="fm-booking-actions">
                      {b.status === 'PENDING' && (
                        <button
                          type="button"
                          className="fm-btn fm-btn-danger"
                          disabled={busyId === b.id}
                          onClick={() => cancelBooking(b.id)}
                        >
                          Cancel booking
                        </button>
                      )}
                      {b.status === 'COMPLETED' &&
                        (reviewedIds.has(b.id) ? (
                          <small>Thanks, your review was sent.</small>
                        ) : (
                          <button
                            type="button"
                            className="fm-btn fm-btn-primary"
                            onClick={() => openReview(b)}
                          >
                            Leave a review
                          </button>
                        ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {reviewing && (
        <Dialog
          title={`Review ${reviewing.serviceName}`}
          subtitle={`with ${reviewing.providerName}`}
          onClose={() => setReviewing(null)}
        >
          <form onSubmit={submitReview}>
            <p className="fm-dialog-title">How was the job?</p>
            {reviewError && <div className="fm-dialog-alert">{reviewError}</div>}
            <div className="fm-form-stack">
              <div className="fm-field-label">
                <span id="rating-label">Your rating</span>
                <div className="fm-star-input" role="radiogroup" aria-labelledby="rating-label">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      type="button"
                      key={n}
                      role="radio"
                      aria-checked={rating === n}
                      aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
                      className={n <= rating ? 'fm-on' : ''}
                      onClick={() => setRating(n)}
                    >
                      <Icon name="star" size={28} />
                    </button>
                  ))}
                </div>
              </div>
              <label>
                Comment (optional)
                <textarea
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="How did the job go?"
                />
              </label>
            </div>
            <div className="fm-dialog-actions">
              <button type="button" className="fm-btn fm-btn-ghost" onClick={() => setReviewing(null)}>
                Cancel
              </button>
              <button className="fm-btn fm-btn-primary" disabled={busyId === reviewing.id}>
                {busyId === reviewing.id ? 'Sending…' : 'Submit review'}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </CustomerLayout>
  );
}