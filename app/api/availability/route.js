import { getSettings, getBookings, getBlocks } from '@/lib/db';
import { computeSlots, todayUB, addDays } from '@/lib/slots';

export const dynamic = 'force-dynamic';

// GET /api/availability?service=full  ->  { dates: { "2026-12-10": [480, 600, ...] } }
export async function GET(req) {
  try {
    const serviceId = new URL(req.url).searchParams.get('service');
    const [settings, bookings, blocks] = await Promise.all([getSettings(), getBookings(), getBlocks()]);
    const service = settings.services.find((s) => s.id === serviceId) || settings.services[0];
    const start = todayUB();
    const dates = {};
    for (let i = 0; i <= settings.daysAhead; i++) {
      const date = addDays(start, i);
      dates[date] = computeSlots({ date, duration: service.duration, settings, bookings, blocks });
    }
    return Response.json({ dates, today: start }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
