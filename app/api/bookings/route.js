import { put } from '@vercel/blob';
import { getSettings, getBookings, getBlocks, saveBooking, withLock, newId } from '@/lib/db';
import { computeSlots, isDate, isTime, toMin } from '@/lib/slots';

export const dynamic = 'force-dynamic';

const clean = (v, max) => String(v || '').trim().slice(0, max);

export async function POST(req) {
  try {
    const form = await req.formData();
    const serviceId = clean(form.get('service'), 40);
    const date = clean(form.get('date'), 10);
    const time = clean(form.get('time'), 5);
    const name = clean(form.get('name'), 80);
    const phone = clean(form.get('phone'), 20).replace(/[^\d+]/g, '');
    const location = clean(form.get('location'), 500);
    const note = clean(form.get('note'), 500);
    const file = form.get('payment');

    if (!name || !location) return bad('Нэр болон хаягаа бөглөнө үү.');
    if (phone.replace(/\D/g, '').length < 8) return bad('Утасны дугаараа зөв оруулна уу.');
    if (!isDate(date) || !isTime(time)) return bad('Өдөр, цагаа сонгоно уу.');
    if (!file || typeof file === 'string' || !file.size) return bad('Урьдчилгаа төлбөрийн зургаа хавсаргана уу.');
    if (!file.type?.startsWith('image/')) return bad('Төлбөрийн баримт зураг байх ёстой.');
    if (file.size > 4 * 1024 * 1024) return bad('Зураг хэт том байна.');

    const settings = await getSettings();
    const service = settings.services.find((s) => s.id === serviceId);
    if (!service) return bad('Үйлчилгээгээ сонгоно уу.');
    const start = toMin(time);

    const booking = await withLock('booking', async () => {
      const [bookings, blocks] = await Promise.all([getBookings(), getBlocks()]);
      const free = computeSlots({ date, duration: service.duration, settings, bookings, blocks });
      if (!free.includes(start)) return null;

      const id = newId();
      const blob = await put(`payments/${date}_${id}.jpg`, file, {
        access: 'public',
        addRandomSuffix: true,
        contentType: file.type,
      });
      const b = {
        id, date, start,
        duration: service.duration,
        serviceId: service.id,
        serviceName: service.name,
        price: service.price,
        name, phone, location, note,
        paymentUrl: blob.url,
        status: 'pending',
        createdAt: Date.now(),
      };
      await saveBooking(b);
      return b;
    });

    if (!booking) {
      return Response.json({ error: 'Уучлаарай, энэ цаг дөнгөж сая захиалагдсан байна. Өөр цаг сонгоно уу.', taken: true }, { status: 409 });
    }
    return Response.json({ ok: true, id: booking.id });
  } catch (e) {
    console.error(e);
    return Response.json({ error: 'Алдаа гарлаа. Дахин оролдоно уу.' }, { status: 500 });
  }
}

function bad(msg) {
  return Response.json({ error: msg }, { status: 400 });
}
