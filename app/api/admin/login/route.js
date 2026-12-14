import crypto from 'node:crypto';
import { json, readJson } from '@/lib/server/http';
import { setAdmin } from '@/lib/server/session';
import { limited } from '@/lib/server/limit';

export async function POST(req) {
  if (!process.env.ADMIN_PASSWORD) return json({ error: 'ADMIN_PASSWORD is not set on the server.' }, 503);
  if (limited(req, 'admin', 6, 15 * 60 * 1000)) return json({ error: 'Too many tries.' }, 429);
  const b = await readJson(req, 300);
  const a = Buffer.from(String(b?.password ?? '')), c = Buffer.from(process.env.ADMIN_PASSWORD);
  if (a.length !== c.length || !crypto.timingSafeEqual(a, c)) return json({ error: 'Wrong password.' }, 401);
  await setAdmin();
  return json({ ok: true });
}
