import { useEffect, useMemo, useState } from 'react';
import client, { apiErrorMessage } from '../api/client';
import Icon from '../components/Icon';
import ProviderLayout from '../components/ProviderLayout';
import {
  DAYS,
  DEFAULT_RANGE,
  MON_TO_SAT,
  WEEKDAYS,
  nextRange,
  presetSchedule,
  scheduleFromWindows,
  validateDay,
  windowsFromSchedule,
} from '../utils/availability';
import '../provider.css';

const WEEKDAY_HEADERS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

// Your hours repeat every week, so each date on the calendar belongs to one weekday
const dayOf = (date) => DAYS[(date.getDay() + 6) % 7];
const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export default function ProviderAvailability() {
  const [schedule, setSchedule] = useState(null);
  const [slotMinutes, setSlotMinutes] = useState(60);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);

  const today = useMemo(() => new Date(), []);
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(today);

  useEffect(() => {
    client
      .get('/api/provider/availability')
      .then(({ data }) => {
        setSchedule(scheduleFromWindows(data.windows));
        setSlotMinutes(data.slotMinutes);
      })
      .catch((e) => setLoadError(apiErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  const dayErrors = useMemo(() => {
    if (!schedule) return {};
    return Object.fromEntries(DAYS.map((day) => [day.key, validateDay(schedule[day.key], slotMinutes)]));
  }, [schedule, slotMinutes]);

  const hasErrors = Object.values(dayErrors).some(Boolean);
  const daysOpen = schedule ? DAYS.filter((day) => schedule[day.key].length > 0).length : 0;

  // Every edit goes through here, so the "Saved" message goes away as soon as something changes
  const change = (next) => {
    setSchedule(next);
    setSaved(false);
    setSaveError('');
  };

  const toggleDay = (key, on) => {
    change({ ...schedule, [key]: on ? [{ ...DEFAULT_RANGE }] : [] });
  };

  const updateRange = (key, index, field, value) => {
    change({
      ...schedule,
      [key]: schedule[key].map((range, i) => (i === index ? { ...range, [field]: value } : range)),
    });
  };

  const addRange = (key) => {
    change({ ...schedule, [key]: [...schedule[key], nextRange(schedule[key])] });
  };

  const removeRange = (key, index) => {
    change({ ...schedule, [key]: schedule[key].filter((_, i) => i !== index) });
  };

  const save = async () => {
    setSaving(true);
    setSaveError('');
    setSaved(false);
    try {
      const { data } = await client.put('/api/provider/availability', {
        windows: windowsFromSchedule(schedule),
      });
      setSchedule(scheduleFromWindows(data.windows));
      setSaved(true);
    } catch (e) {
      setSaveError(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  // ----- calendar -----
  const monthLabel = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const leadingBlanks = (month.getDay() + 6) % 7; // the grid starts on Monday
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const shiftMonth = (by) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));

  const selectedDay = dayOf(selected);
  const ranges = schedule ? schedule[selectedDay.key] : [];
  const isOpen = ranges.length > 0;
  const selectedLabel = `${selected.toLocaleDateString('en-GB', { weekday: 'long' })}, ${selected.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`;

  return (
    <ProviderLayout>
      <div className="fm-dash">
        <div className="fm-page-header">
          <div>
            <h1>Availability</h1>
            <p>Choose the hours customers can book you. They only see times inside these hours.</p>
          </div>
          <button
            type="button"
            className="fm-btn fm-btn-primary"
            onClick={save}
            disabled={saving || loading || !schedule || hasErrors}
          >
            {saving ? 'Saving…' : 'Save schedule'}
          </button>
        </div>

        {loadError && (
          <div className="fm-alert-error" role="alert">
            <span>{loadError}</span>
          </div>
        )}
        {saveError && (
          <div className="fm-alert-error" role="alert">
            <span>{saveError}</span>
          </div>
        )}
        {hasErrors && (
          <div className="fm-alert-error" role="alert">
            <span>Some days have a problem (marked with a red dot). Fix them to save.</span>
          </div>
        )}
        {saved && (
          <div className="fm-alert-success" role="status">
            Saved. Customers can now book you on {daysOpen} {daysOpen === 1 ? 'day' : 'days'} a week.
          </div>
        )}

        {loading ? (
          <div className="fm-availability-grid">
            <div className="fm-skeleton-block" style={{ height: 420 }} />
            <div className="fm-skeleton-block" style={{ height: 420 }} />
          </div>
        ) : (
          schedule && (
            <>
              <p className="fm-info-note">
                Every booking takes one {slotMinutes}-minute slot. A slot is taken as soon as a
                customer books it, whichever of your services they choose, and it opens up again if
                the booking is cancelled or declined. Bookings you already have are not affected when
                you change your hours.
              </p>

              <div className="fm-availability-grid">
                <div className="fm-card fm-calendar-card">
                  <div className="fm-calendar-head">
                    <button
                      type="button"
                      className="fm-prev"
                      aria-label="Previous month"
                      onClick={() => shiftMonth(-1)}
                    >
                      <Icon name="chevron" size={16} />
                    </button>
                    <h3>{monthLabel}</h3>
                    <button type="button" aria-label="Next month" onClick={() => shiftMonth(1)}>
                      <Icon name="chevron" size={16} />
                    </button>
                  </div>

                  <div className="fm-calendar-grid">
                    {WEEKDAY_HEADERS.map((d) => (
                      <b key={d}>{d}</b>
                    ))}
                    {Array.from({ length: leadingBlanks }, (_, i) => (
                      <span key={`blank-${i}`} />
                    ))}
                    {Array.from({ length: daysInMonth }, (_, i) => {
                      const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
                      const day = dayOf(date);
                      const classes = [
                        sameDay(date, selected) ? 'fm-selected' : '',
                        sameDay(date, today) ? 'fm-today' : '',
                        dayErrors[day.key] ? 'fm-has-error' : '',
                      ]
                        .filter(Boolean)
                        .join(' ');
                      return (
                        <button
                          type="button"
                          key={date.getDate()}
                          className={classes}
                          aria-pressed={sameDay(date, selected)}
                          aria-label={`${date.toDateString()}${schedule[day.key].length ? ', bookable' : ''}`}
                          onClick={() => setSelected(date)}
                        >
                          {i + 1}
                          {(schedule[day.key].length > 0 || dayErrors[day.key]) && <i />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="fm-calendar-legend">
                    <span>
                      <i /> You take bookings on this day
                    </span>
                  </div>

                  <div className="fm-quick-set">
                    <span>Quick set</span>
                    <button
                      type="button"
                      className="fm-btn fm-btn-secondary"
                      onClick={() => change(presetSchedule(WEEKDAYS))}
                    >
                      Mon–Fri, 9 am to 5 pm
                    </button>
                    <button
                      type="button"
                      className="fm-btn fm-btn-secondary"
                      onClick={() => change(presetSchedule(MON_TO_SAT))}
                    >
                      Mon–Sat, 9 am to 5 pm
                    </button>
                    <button
                      type="button"
                      className="fm-btn fm-btn-secondary"
                      onClick={() => change(presetSchedule([]))}
                    >
                      Clear all
                    </button>
                  </div>
                </div>

                <div className="fm-card fm-slots-card">
                  <div className="fm-card-heading">
                    <div>
                      <h3>{selectedLabel}</h3>
                      <p>Your hours repeat every {selectedDay.label}</p>
                    </div>
                    <span className={`fm-badge ${isOpen ? 'fm-badge-completed' : 'fm-badge-off'}`}>
                      {isOpen ? 'Available' : 'Unavailable'}
                    </span>
                  </div>

                  <div className="fm-availability-toggle">
                    <span>
                      <b>Available for bookings</b>
                      <small>Customers can book you on {selectedDay.label}s</small>
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isOpen}
                      aria-label={`Available on ${selectedDay.label}s`}
                      className={`fm-switch ${isOpen ? 'fm-on' : ''}`}
                      onClick={() => toggleDay(selectedDay.key, !isOpen)}
                    >
                      <i />
                    </button>
                  </div>

                  <h4>Working hours</h4>
                  {isOpen ? (
                    <div className="fm-slots">
                      {ranges.map((range, index) => (
                        <div key={index}>
                          <Icon name="clock" />
                          <input
                            type="time"
                            value={range.start}
                            aria-label={`${selectedDay.label} range ${index + 1} start`}
                            onChange={(e) => updateRange(selectedDay.key, index, 'start', e.target.value)}
                          />
                          <span>to</span>
                          <input
                            type="time"
                            value={range.end}
                            aria-label={`${selectedDay.label} range ${index + 1} end`}
                            onChange={(e) => updateRange(selectedDay.key, index, 'end', e.target.value)}
                          />
                          <button
                            type="button"
                            aria-label={`Remove ${selectedDay.label} range ${index + 1}`}
                            onClick={() => removeRange(selectedDay.key, index)}
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="fm-slots-empty">
                      You’re not taking bookings on {selectedDay.label}s. Switch the day on to set
                      your hours.
                    </p>
                  )}

                  {dayErrors[selectedDay.key] && (
                    <p className="fm-day-error">{dayErrors[selectedDay.key]}</p>
                  )}

                  {isOpen && (
                    <button
                      type="button"
                      className="fm-btn fm-btn-secondary"
                      onClick={() => addRange(selectedDay.key)}
                    >
                      <Icon name="plus" size={16} /> Add time range
                    </button>
                  )}
                </div>
              </div>
            </>
          )
        )}
      </div>
    </ProviderLayout>
  );
}