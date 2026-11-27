import bcrypt from 'bcryptjs';
import { getUserByPhone } from '@/lib/db';
import { startSession } from '@/lib/auth';
import { normalizePhone } from '@/lib/shared';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const user = getUserByPhone(normalizePhone(body.phone));
  if (!user || !(await bcrypt.compare(String(body.password ?? ''), user.password_hash))) {
    return Response.json({ error: 'Wrong phone number or password.' }, { status: 401 });
  }
  await startSession(user.id);
  return Response.json({ ok: true });
}
