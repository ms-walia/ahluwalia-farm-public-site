import { json, readJson } from '@/lib/server/http';
import { getUser } from '@/lib/server/session';
import { getAddrs, saveAddrs, ordersFor } from '@/lib/server/profile';
import { limited } from '@/lib/server/limit';

// Logged-in customer only. GET gives their details, saved addresses and past orders (?a=1 gives only the addresses).
export async function GET(req) {
  const user = await getUser();
  if (!user) return json({ error: 'Please log in.', login: true }, 401);
  const addresses = await getAddrs(user.phone);
  if (new URL(req.url).searchParams.get('a')) return json({ addresses });
  return json({ user, addresses, orders: await ordersFor(user.phone) });
}
// Body: { addresses: [...] } replaces the saved list (each one is checked again here).
export async function POST(req) {
  const user = await getUser();
  if (!user) return json({ error: 'Please log in.', login: true }, 401);
  if (limited(req, 'profile', 30, 10 * 60 * 1000)) return json({ error: 'Too many changes. Please wait a few minutes.' }, 429);
  const b = await readJson(req, 8000);
  if (!b || !Array.isArray(b.addresses)) return json({ error: 'Something went wrong. Please try again.' }, 400);
  return json({ ok: true, addresses: await saveAddrs(user.phone, b.addresses) });
}
