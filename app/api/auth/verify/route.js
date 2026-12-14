import { json, readJson } from '@/lib/server/http';
import { demoMode, DEMO_CODE, setSession } from '@/lib/server/session';
import { validPhone, clean } from '@/lib/clean';
import { limited } from '@/lib/server/limit';

export async function POST(req) {
  if (limited(req, 'verify', 15, 10 * 60 * 1000)) return json({ error: 'Too many tries. Please wait a few minutes.' }, 429);
  const b = await readJson(req, 600);
  const phone = String(b?.phone ?? '').replace(/\D/g, '');
  const name = clean(b?.name, 60);
  if (!validPhone(phone)) return json({ error: 'Enter a valid mobile number.' }, 400);
  if (name.length < 2) return json({ error: 'Please enter your name.' }, 400);
  if (!demoMode()) return json({ error: 'SMS login is not connected yet.' }, 501);
  if (String(b?.code ?? '').trim() !== DEMO_CODE) return json({ error: 'That code is not right. Try again.' }, 401);
  await setSession({ phone, name });
  return json({ ok: true, user: { phone, name } });
}
