import { json, readJson } from '@/lib/server/http';
import { limited } from '@/lib/server/limit';
import { retailOn, checkLogin, setRetailer } from '@/lib/server/retailer';

export async function POST(req) {
  if (!retailOn()) return json({ error: 'The retailer store is not switched on yet.' }, 503);
  if (limited(req, 'retail-login', 8, 15 * 60 * 1000)) return json({ error: 'Too many tries. Please wait a few minutes.' }, 429);
  const b = await readJson(req, 1000);
  const r = b && checkLogin(String(b.username ?? '').slice(0, 60), String(b.password ?? '').slice(0, 100));
  if (!r) return json({ error: 'Username or password is not right.' }, 401);
  await setRetailer(r);
  return json({ ok: true, name: r.name, address: r.address });
}
