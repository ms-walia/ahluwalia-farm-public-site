import { outIds } from '@/lib/server/stock';
import { notifyAdmin } from '@/lib/server/push';
import { json, readJson } from '@/lib/server/http';
import { limited } from '@/lib/server/limit';
import { clean } from '@/lib/clean';
import { WA_NUMBER } from '@/lib/config/site';
import { getRetailer } from '@/lib/server/retailer';
import { createOrder, getOrder, newOrderId, claimReq, releaseReq } from '@/lib/server/store';
import { buildItems, pack, textPlaced } from '@/lib/server/retailOrders';

function reply(o) {
  const w = pack(textPlaced(o));
  return json({ id: o.id, total: o.totals.total, payMethod: o.payment?.method === 'cod' ? 'cod' : 'upi', whatsapp: w });
}

// Body: { reqId, items: [{ id, grams, qty }], notes }. The browser sends no prices; they are worked out here.
export async function POST(req) {
  if (limited(req, 'retail-order', 20, 10 * 60 * 1000)) return json({ error: 'Too many orders. Please wait a few minutes.' }, 429);
  const me = await getRetailer();
  if (!me) return json({ error: 'Please log in again.', login: true }, 401);
  const b = await readJson(req, 6000);
  if (!b || !Array.isArray(b.items) || !b.items.length) return json({ error: 'Your order is empty.' }, 400);
  if (b.items.length > 40) return json({ error: 'Too many lines in one order.' }, 400);

  const built = buildItems(b.items, await outIds());
  if (built.error) return json({ error: built.error }, 400);
  const id = newOrderId();
  const reqId = clean(b.reqId, 60) || null;
  if (reqId) {
    const earlier = await claimReq(reqId, id).catch(() => null);
    if (earlier) { const old = await getOrder(earlier); return old && old.retailer?.username === me.username ? reply(old) : json({ error: 'Your order is already being placed. Please wait a moment.' }, 409); }
  }
  const order = {
    id, kind: 'retail', createdAt: new Date().toISOString(), status: 'pending',
    retailer: { username: me.username, name: me.name, address: me.address || '' },
    customer: { name: me.name, phone: '' },
    address: { name: me.name, line: me.address || 'Retailer order: delivery arranged on WhatsApp', city: '', state: '', pin: '' },
    notes: clean(b.notes, 200),
    items: built.items, totals: built.totals, revision: 0, review: null,
    thread: [{ at: new Date().toISOString(), by: 'retailer', type: 'placed', text: 'Order placed' }],
    payment: { method: b.payment === 'cod' ? 'cod' : 'upi', status: 'pending', razorpayOrderId: null, razorpayPaymentId: null }, shipment: null,
  };
  try { await createOrder(order); }
  catch (e) { console.error('RETAIL_ORDER_SAVE_FAILED', e.message); if (reqId) await releaseReq(reqId); return json({ error: 'We could not record your order just now. Please try again in a minute.' }, 503); }
  notifyAdmin({ title: 'New retailer order', body: order.retailer.name + ' · Rs ' + Math.round(order.totals.total).toLocaleString('en-IN') + ' · ' + (order.payment?.method === 'cod' ? 'Cash on delivery' : 'UPI'), tag: order.id });
  return reply(order);
}
