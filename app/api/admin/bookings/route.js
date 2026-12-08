import { del } from '@vercel/blob';
import { isAdmin, unauthorized } from '@/lib/auth';
import { getBookings, getBooking, saveBooking, deleteBooking } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const bookings = await getBookings();
  bookings.sort((a, b) => (a.date === b.date ? a.start - b.start : a.date < b.date ? -1 : 1));
  return Response.json({ bookings });
}

// PATCH { id, status: 'confirmed' | 'cancelled' | 'pending' }
export async function PATCH(req) {
  if (!(await isAdmin())) return unauthorized();
  const { id, status } = await req.json();
  if (!['pending', 'confirmed', 'cancelled'].includes(status)) {
    return Response.json({ error: 'Буруу төлөв' }, { status: 400 });
  }
  const b = await getBooking(id);
  if (!b) return Response.json({ error: 'Олдсонгүй' }, { status: 404 });
  b.status = status;
  await saveBooking(b);
  return Response.json({ ok: true, booking: b });
}

export async function DELETE(req) {
  if (!(await isAdmin())) return unauthorized();
  const id = new URL(req.url).searchParams.get('id');
  const b = await getBooking(id);
  if (b?.paymentUrl) await del(b.paymentUrl).catch(() => {});
  await deleteBooking(id);
  return Response.json({ ok: true });
}
