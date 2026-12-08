import { Redis } from '@upstash/redis';

let client;
export function db() {
  if (!client) {
    const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token) {
      throw new Error('Redis is not connected. Add Upstash Redis in Vercel → Storage.');
    }
    client = new Redis({ url, token });
  }
  return client;
}

const parse = (v) => (typeof v === 'string' ? JSON.parse(v) : v);

const allDays = (open, close) =>
  Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [String(d), { open, close, off: false }]));

export const DEFAULT_SETTINGS = {
  brand: 'Glamour Ready',
  phone: '88993740',
  deposit: 10000,
  bank: 'Хаан банк · 0000000000 · Данс эзэмшигчийн нэр',
  buffer: 30,
  minNoticeHours: 2,
  daysAhead: 60,
  heroId: null,
  hours: allDays('05:00', '22:00'), // earliest start, latest start
  services: [
    { id: 'full', name: 'Бүтэн сет (Будалт + Үс засалт)', price: 120000, duration: 90 },
    { id: 'makeup', name: 'Зөвхөн нүүр будалт', price: 90000, duration: 60 },
  ],
};

export async function getSettings() {
  const stored = parse(await db().get('settings'));
  return { ...DEFAULT_SETTINGS, ...(stored || {}), hours: { ...DEFAULT_SETTINGS.hours, ...(stored?.hours || {}) } };
}

export async function saveSettings(s) {
  await db().set('settings', JSON.stringify(s));
}

async function hashAll(key) {
  const h = await db().hgetall(key);
  return h ? Object.values(h).map(parse) : [];
}

async function hashPut(key, obj) {
  await db().hset(key, { [obj.id]: JSON.stringify(obj) });
}

async function hashGet(key, id) {
  const v = await db().hget(key, id);
  return v ? parse(v) : null;
}

// Bookings
export const getBookings = () => hashAll('bookings');
export const getBooking = (id) => hashGet('bookings', id);
export const saveBooking = (b) => hashPut('bookings', b);
export const deleteBooking = (id) => db().hdel('bookings', id);

// Blocked times
export const getBlocks = () => hashAll('blocks');
export const saveBlock = (b) => hashPut('blocks', b);
export const deleteBlock = (id) => db().hdel('blocks', id);

// Gallery
export async function getGallery() {
  const items = await hashAll('gallery');
  return items.sort((a, b) => b.createdAt - a.createdAt);
}
export const getPhoto = (id) => hashGet('gallery', id);
export const savePhoto = (p) => hashPut('gallery', p);
export const deletePhoto = (id) => db().hdel('gallery', id);

// Simple lock so two people can't grab the same slot at the same moment
export async function withLock(name, fn) {
  const key = `lock:${name}`;
  for (let i = 0; i < 20; i++) {
    const ok = await db().set(key, '1', { nx: true, px: 8000 });
    if (ok) {
      try {
        return await fn();
      } finally {
        await db().del(key);
      }
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Түр завгүй байна, дахин оролдоно уу.');
}

export const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
