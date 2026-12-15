import { json } from '@/lib/server/http';
import { getRetailer } from '@/lib/server/retailer';
import { listOrders } from '@/lib/server/store';
import { view } from '@/lib/server/retailOrders';

// A retailer's own orders (never anyone else's).
export async function GET() {
  const me = await getRetailer();
  if (!me) return json({ error: 'Please log in.' }, 401);
  const all = await listOrders(200).catch(() => []);
  return json({ orders: all.filter((o) => o.kind === 'retail' && o.retailer?.username === me.username).slice(0, 40).map(view) });
}
