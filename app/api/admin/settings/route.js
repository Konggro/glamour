import { isAdmin, unauthorized } from '@/lib/auth';
import { getSettings, saveSettings } from '@/lib/db';
import { isTime } from '@/lib/slots';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  return Response.json({ settings: await getSettings() });
}

export async function PUT(req) {
  if (!(await isAdmin())) return unauthorized();
  const body = await req.json();
  const current = await getSettings();
  const num = (v, def, min, max) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
  };

  const hours = {};
  for (const d of ['0', '1', '2', '3', '4', '5', '6']) {
    const h = body.hours?.[d] || current.hours[d];
    hours[d] = {
      open: isTime(h.open) ? h.open : current.hours[d].open,
      close: isTime(h.close) ? h.close : current.hours[d].close,
      off: Boolean(h.off),
    };
  }

  const services = (Array.isArray(body.services) ? body.services : current.services)
    .filter((s) => s && String(s.name || '').trim())
    .slice(0, 10)
    .map((s, i) => ({
      id: String(s.id || `svc${i}`).slice(0, 40),
      name: String(s.name).trim().slice(0, 80),
      price: num(s.price, 0, 0, 100000000),
      duration: Math.ceil(num(s.duration, 60, 15, 600) / 15) * 15,
    }));
  if (!services.length) return Response.json({ error: 'Дор хаяж нэг үйлчилгээ байх ёстой.' }, { status: 400 });

  const next = {
    ...current,
    phone: String(body.phone ?? current.phone).slice(0, 30),
    bank: String(body.bank ?? current.bank).slice(0, 300),
    deposit: num(body.deposit, current.deposit, 0, 10000000),
    buffer: num(body.buffer, current.buffer, 0, 240),
    minNoticeHours: num(body.minNoticeHours, current.minNoticeHours, 0, 168),
    daysAhead: num(body.daysAhead, current.daysAhead, 7, 365),
    heroId: body.heroId === undefined ? current.heroId : body.heroId,
    hours,
    services,
  };
  await saveSettings(next);
  return Response.json({ ok: true, settings: next });
}
