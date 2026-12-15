// Retailer logins. The list lives in the RETAIL_LOGINS setting on the host, never in the code:
//   username|Display Name|Address|salt|hash;...   (the older 4-part form without Address still works)
// Make an entry with:  node scripts/retail-login.mjs "Display Name" username
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { makeToken, readToken } from '@/lib/server/session';

export const retailOn = () => !!process.env.RETAIL_LOGINS;
const COOKIE = 'af_retail';
const hash = (pw, salt) => crypto.scryptSync(String(pw), salt, 32).toString('hex');

function entries() {
  return String(process.env.RETAIL_LOGINS || '').split(';').map((s) => s.trim()).filter(Boolean).map((s) => { const p = s.split('|'); const [u, name] = p; const [address, salt, h] = p.length >= 5 ? [p[2], p[3], p[4]] : ['', p[2], p[3]]; return { u, name, address, salt, h }; }).filter((e) => e.u && e.name && e.salt && e.h);
}
export function checkLogin(username, password) {
  const e = entries().find((x) => x.u === String(username).trim().toLowerCase());
  // Always do the same work, so a wrong username and a wrong password take the same time.
  const salt = e ? e.salt : 'x'.repeat(16), want = Buffer.from(e ? e.h : '0'.repeat(64), 'hex'), got = Buffer.from(hash(password, salt), 'hex');
  const ok = !!e && want.length === got.length && crypto.timingSafeEqual(want, got);
  return ok ? { username: e.u, name: e.name, address: e.address } : null;
}
export async function setRetailer(r) { (await cookies()).set(COOKIE, makeToken({ r: r.username }, 7), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 7 * 86400 }); }
export async function clearRetailer() { (await cookies()).delete(COOKIE); }
export async function getRetailer() {
  const t = readToken((await cookies()).get(COOKIE)?.value);
  // A retailer who was removed from RETAIL_LOGINS loses access at once, even with a valid cookie.
  const e = t && t.r ? entries().find((x) => x.u === t.r) : null;
  return e ? { username: e.u, name: e.name, address: e.address } : null;
}
