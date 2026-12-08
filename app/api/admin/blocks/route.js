import { isAdmin, unauthorized } from '@/lib/auth';
import { getBlocks, saveBlock, deleteBlock, newId } from '@/lib/db';
import { isDate, isTime, toMin, addDays, todayUB } from '@/lib/slots';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const today = todayUB();
  const blocks = (await getBlocks())
    .filter((b) => b.date >= today)
    .sort((a, b) => (a.date === b.date ? (a.start || 0) - (b.start || 0) : a.date < b.date ? -1 : 1));
  return Response.json({ blocks });
}

// POST { date, toDate?, allDay, from?, to?, note? }
export async function POST(req) {
  if (!(await isAdmin())) return unauthorized();
  const { date, toDate, allDay, from, to, note } = await req.json();
  if (!isDate(date)) return bad('Өдрөө сонгоно уу.');
  const last = isDate(toDate) && toDate > date ? toDate : date;

  let start = 0;
  let end = 24 * 60;
  if (!allDay) {
    if (!isTime(from) || !isTime(to)) return bad('Эхлэх, дуусах цагаа оруулна уу.');
    start = toMin(from);
    end = toMin(to);
    if (end <= start) return bad('Дуусах цаг эхлэх цагаас хойш байх ёстой.');
  }

  const created = [];
  for (let d = date, i = 0; d <= last && i < 120; d = addDays(d, 1), i++) {
    const block = { id: newId() + i, date: d, allDay: Boolean(allDay), start, end, note: String(note || '').slice(0, 120) };
    await saveBlock(block);
    created.push(block);
  }
  return Response.json({ ok: true, created });
}

export async function DELETE(req) {
  if (!(await isAdmin())) return unauthorized();
  const id = new URL(req.url).searchParams.get('id');
  await deleteBlock(id);
  return Response.json({ ok: true });
}

function bad(msg) {
  return Response.json({ error: msg }, { status: 400 });
}
