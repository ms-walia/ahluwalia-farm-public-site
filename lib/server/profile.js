import { kvGet, kvSet, listOrders } from '@/lib/server/store';
import { checkAddress } from '@/lib/server/address';
import { clean } from '@/lib/clean';

// A customer's saved delivery addresses live on the server (keyed by mobile number), so they follow the customer to any phone or computer.
export async function getAddrs(phone) { const v = await kvGet('addrs:' + phone).catch(() => null); return Array.isArray(v) ? v : []; }
export async function saveAddrs(phone, list) {
  const out = [], seen = new Set();
  for (const a of Array.isArray(list) ? list.slice(0, 8) : []) {
    const { address, error } = checkAddress(a);
    if (error) continue;
    let id = clean(a?.id, 24).replace(/[^A-Za-z0-9_-]/g, '') || 'a' + Date.now() + out.length;
    if (seen.has(id)) id += out.length;
    seen.add(id); out.push({ id, ...address });
  }
  await kvSet('addrs:' + phone, out);
  return out;
}
// Past orders for this mobile number, newest first. Looks through the most recent 300 orders.
export async function ordersFor(phone, max = 30) {
  const all = await listOrders(300).catch(() => []);
  return all.filter((o) => o?.customer?.phone === phone).slice(0, max).map((o) => ({
    id: o.id, createdAt: o.createdAt, status: o.status, total: o.totals?.total ?? 0,
    payment: o.payment?.status || 'pending', method: o.payment?.method || '',
    items: (o.items || []).map((i) => ({ name: i.name, size: i.size, qty: i.qty })),
    address: o.address ? [o.address.line, o.address.city, o.address.pin].filter(Boolean).join(', ') : '',
    shipment: o.shipment ? { courier: o.shipment.courier || '', awb: o.shipment.awb || '', trackUrl: o.shipment.trackUrl || '' } : null,
  }));
}
