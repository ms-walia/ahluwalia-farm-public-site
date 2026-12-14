import { json, readJson } from '@/lib/server/http';
import { demoMode } from '@/lib/server/session';
import { validPhone } from '@/lib/clean';
import { limited } from '@/lib/server/limit';

// Step 1 of login. In demo mode no SMS is sent. To go live, send a real code here (MSG91, Twilio, Firebase)
// and keep the code with an expiry in lib/store.js, then check it in /api/auth/verify.
export async function POST(req) {
  if (limited(req, 'otp', 8, 10 * 60 * 1000)) return json({ error: 'Too many tries. Please wait a few minutes.' }, 429);
  const b = await readJson(req, 500);
  const phone = String(b?.phone ?? '').replace(/\D/g, '');
  if (!validPhone(phone)) return json({ error: 'Enter a valid 10-digit Indian mobile number.' }, 400);
  if (!demoMode()) return json({ error: 'SMS login is not connected yet.' }, 501);
  return json({ ok: true, demo: true });
}
