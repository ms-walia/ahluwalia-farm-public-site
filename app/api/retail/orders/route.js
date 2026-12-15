import { json } from '@/lib/server/http';
import { getRetailer } from '@/lib/server/retailer';
import { listOrders } from '@/lib/server/store';

// A retailer's own past orders (never anyone else's).
export async function GET() {
  const me = await getRetailer();
  if (!me) return json({ error: 'Please log in.' }, 401);
  const all = await listOrders(200).catch(() => []);
  const mine = all.filter((o) => o.kind === 'retail' && o.retailer?.username === me.username).slice(0, 30)
    .map((o) => ({ id: o.id, createdAt: o.createdAt, status: o.status, total: o.totals?.total, weightKg: o.totals?.weightKg, bulk: !!o.totals?.bulk, items: (o.items || []).map((i) => ({ name: i.name, size: i.size, qty: i.qty })) }));
  return json({ orders: mine });
}
