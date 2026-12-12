// Every date and time on the site is read in Central time (America/Chicago).
// One place, so nothing drifts to the visitor's own clock.
export const TIME_ZONE = 'America/Chicago';
export const TIME_ZONE_LABEL = 'Central';

// A plain calendar day ("2010-10-19") is anchored at noon UTC, so no time zone
// can push it onto the day before or after.
const toDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  const date = day ? new Date(`${day[0]}T12:00:00Z`) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** Today's calendar date in Central time, as "2026-12-11"; offsetDays can step back. */
export function todayISO(offsetDays = 0) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type) => parts.find((p) => p.type === type)?.value;
  const day = new Date(`${part('year')}-${part('month')}-${part('day')}T12:00:00Z`);
  if (offsetDays) day.setUTCDate(day.getUTCDate() + offsetDays);
  return day.toISOString().slice(0, 10);
}

/** "Dec 11, 2026" — a day as it falls in Central time. */
export function formatDate(value, options = {}) {
  const date = toDate(value);
  if (!date) return '';
  return date.toLocaleDateString('en-US', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  });
}

/** "Dec 11, 2026 at 3:15 PM CST" — the moment, always in Central. */
export function formatDateTime(value, options = {}) {
  const date = toDate(value);
  if (!date) return '';
  const day = date.toLocaleDateString('en-US', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const time = date.toLocaleTimeString('en-US', {
    timeZone: TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
    ...options,
  });
  return `${day} at ${time}`;
}