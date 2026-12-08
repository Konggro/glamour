import { checkPassword, setSession, clearSession } from '@/lib/auth';

export async function POST(req) {
  const { password } = await req.json().catch(() => ({}));
  if (!process.env.ADMIN_PASSWORD) {
    return Response.json({ error: 'ADMIN_PASSWORD тохируулаагүй байна (Vercel → Settings → Environment Variables).' }, { status: 500 });
  }
  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 800));
    return Response.json({ error: 'Нууц үг буруу байна.' }, { status: 401 });
  }
  await setSession();
  return Response.json({ ok: true });
}

export async function DELETE() {
  await clearSession();
  return Response.json({ ok: true });
}
