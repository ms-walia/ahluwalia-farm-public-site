import crypto from 'node:crypto';
import { cookies } from 'next/headers';

// Demo mode = no real SMS provider yet. The fixed code 123456 works and the signing secret has a built-in fallback.
// Set ALLOW_DEMO_OTP=false and a real AUTH_SECRET before taking real orders.
export const demoMode = () => process.env.ALLOW_DEMO_OTP !== 'false';
export const DEMO_CODE = '123456';

function secret() {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  if (demoMode()) return 'af-demo-secret-not-for-production';
  throw new Error('AUTH_SECRET is not set.');
}
const b64 = (s) => Buffer.from(s).toString('base64url');
const sign = (data) => crypto.createHmac('sha256', secret()).update(data).digest('base64url');

export function makeToken(payload, days) {
  const body = b64(JSON.stringify({ ...payload, exp: Date.now() + days * 864e5 }));
  return body + '.' + sign(body);
}
export function readToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  let ok = false;
  try { const a = Buffer.from(sig), b = Buffer.from(sign(body)); ok = a.length === b.length && crypto.timingSafeEqual(a, b); } catch { return null; }
  if (!ok) return null;
  try { const p = JSON.parse(Buffer.from(body, 'base64url').toString()); return p.exp > Date.now() ? p : null; } catch { return null; }
}

const COOKIE = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' };

export async function setSession(user) {
  (await cookies()).set('af_session', makeToken({ phone: user.phone, name: user.name, email: user.email }, 30), { ...COOKIE, maxAge: 30 * 86400 });
}
export async function clearSession() { (await cookies()).delete('af_session'); }
export async function getUser() {
  const t = readToken((await cookies()).get('af_session')?.value);
  return t && t.phone ? { phone: t.phone, name: t.name, email: t.email } : null;
}

export async function setAdmin() { (await cookies()).set('af_admin', makeToken({ admin: true }, 1), { ...COOKIE, maxAge: 86400 }); }
export async function clearAdmin() { (await cookies()).delete('af_admin'); }
export async function isAdmin() {
  const t = readToken((await cookies()).get('af_admin')?.value);
  return !!(t && t.admin);
}
