import { put, del } from '@vercel/blob';
import { isAdmin, unauthorized } from '@/lib/auth';
import { getGallery, getPhoto, savePhoto, deletePhoto, newId } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  return Response.json({ photos: await getGallery() });
}

export async function POST(req) {
  if (!(await isAdmin())) return unauthorized();
  const form = await req.formData();
  const file = form.get('photo');
  if (!file || typeof file === 'string' || !file.type?.startsWith('image/')) {
    return Response.json({ error: 'Зураг сонгоно уу.' }, { status: 400 });
  }
  const id = newId();
  const blob = await put(`gallery/${id}.jpg`, file, { access: 'public', addRandomSuffix: true, contentType: file.type });
  const photo = { id, url: blob.url, caption: String(form.get('caption') || '').slice(0, 120), createdAt: Date.now() };
  await savePhoto(photo);
  return Response.json({ ok: true, photo });
}

export async function DELETE(req) {
  if (!(await isAdmin())) return unauthorized();
  const id = new URL(req.url).searchParams.get('id');
  const p = await getPhoto(id);
  if (p?.url) await del(p.url).catch(() => {});
  await deletePhoto(id);
  return Response.json({ ok: true });
}
