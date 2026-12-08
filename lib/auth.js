import crypto from 'crypto';
import { cookies } from 'next/headers';

const COOKIE = 'gr_admin';

function sessionToken() {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return null;
  return crypto.createHmac('sha256', pw).update('glamour-ready-admin').digest('hex');
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

export function checkPassword(pw) {
  const real = process.env.ADMIN_PASSWORD;
  return Boolean(real) && safeEqual(pw || '', real);
}

export async function setSession() {
  const store = await cookies();
  store.set(COOKIE, sessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function isAdmin() {
  const token = sessionToken();
  if (!token) return false;
  const store = await cookies();
  const v = store.get(COOKIE)?.value;
  return Boolean(v) && safeEqual(v, token);
}

export function unauthorized() {
  return Response.json({ error: 'Нэвтрэх шаардлагатай' }, { status: 401 });
}
