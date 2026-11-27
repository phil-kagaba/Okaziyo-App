import bcrypt from 'bcryptjs';
import { db, getUserByPhone } from '@/lib/db';
import { startSession } from '@/lib/auth';
import { normalizePhone } from '@/lib/shared';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? '').trim().slice(0, 80);
  const location = String(body.location ?? '').trim().slice(0, 120);
  const password = String(body.password ?? '');
  const phone = normalizePhone(body.phone);

  if (name.length < 2) return Response.json({ error: 'Please enter your name.' }, { status: 400 });
  if (phone.length < 9 || phone.length > 15)
    return Response.json({ error: 'Enter a valid WhatsApp number, e.g. +250 788 123 456.' }, { status: 400 });
  if (location.length < 2) return Response.json({ error: 'Please enter your location.' }, { status: 400 });
  if (password.length < 6) return Response.json({ error: 'Password must be at least 6 characters.' }, { status: 400 });
  if (getUserByPhone(phone))
    return Response.json({ error: 'An account with this number already exists. Log in instead.' }, { status: 409 });

  const hash = await bcrypt.hash(password, 10);
  const info = db
    .prepare('INSERT INTO users (name, phone, location, password_hash) VALUES (?, ?, ?, ?)')
    .run(name, phone, location, hash);
  await startSession(Number(info.lastInsertRowid));
  return Response.json({ ok: true });
}
