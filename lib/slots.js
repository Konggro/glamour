// Time + availability logic. All dates are "YYYY-MM-DD" in Ulaanbaatar time,
// all times are minutes since midnight (e.g. 13:30 -> 810).

export const TZ = 'Asia/Ulaanbaatar';
export const STEP = 30; // a new appointment can start every 30 minutes

export const toMin = (t) => {
  const [h, m] = String(t).split(':').map(Number);
  return h * 60 + (m || 0);
};

export const toHHMM = (min) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export function todayUB() {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
}

export function nowMinUB() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date());
  const h = Number(parts.find((p) => p.type === 'hour').value);
  const m = Number(parts.find((p) => p.type === 'minute').value);
  return h * 60 + m;
}

export const weekday = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();

export function addDays(date, n) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
export const isTime = (s) => /^\d{2}:\d{2}$/.test(s || '');

/**
 * Free start times for one day.
 * Each booking occupies [start, start + duration + buffer) so there is always
 * a 30-minute gap (travel / clean-up) after every appointment.
 */
export function computeSlots({ date, duration, settings, bookings, blocks }) {
  const buffer = Number(settings.buffer) || 0;
  const today = todayUB();
  if (date < today) return [];

  const day = settings.hours?.[String(weekday(date))];
  if (!day || day.off) return [];

  const dayBlocks = blocks.filter((b) => b.date === date);
  if (dayBlocks.some((b) => b.allDay)) return [];

  // open = earliest start time, close = latest start time
  // (an appointment may run past it, e.g. 22:00 start -> 23:30 end)
  const open = toMin(day.open);
  const lastStart = toMin(day.close);

  const busy = [
    ...bookings
      .filter((b) => b.date === date && b.status !== 'cancelled')
      .map((b) => [b.start, b.start + b.duration + buffer]),
    ...dayBlocks.map((b) => [b.start, b.end]),
  ];

  let earliest = open;
  if (date === today) {
    const notice = (Number(settings.minNoticeHours) || 0) * 60;
    earliest = Math.max(open, Math.ceil((nowMinUB() + notice) / STEP) * STEP);
  }

  const out = [];
  for (let s = open; s <= lastStart && s + duration <= 24 * 60; s += STEP) {
    if (s < earliest) continue;
    const e = s + duration + buffer;
    if (busy.some(([a, b]) => s < b && a < e)) continue;
    out.push(s);
  }
  return out;
}

export function formatPrice(n) {
  return `${Number(n || 0).toLocaleString('en-US')}₮`;
}

export function formatDuration(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h && m) return `${h} цаг ${m} мин`;
  if (h) return `${h} цаг`;
  return `${m} мин`;
}

export const WEEKDAYS = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'];
export const WEEKDAYS_SHORT = ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя'];

export function formatDateMn(date) {
  const [y, m, d] = date.split('-').map(Number);
  return `${y}.${String(m).padStart(2, '0')}.${String(d).padStart(2, '0')} (${WEEKDAYS[weekday(date)]})`;
}
