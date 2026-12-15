import { json, readJson } from '@/lib/server/http';
import { limited } from '@/lib/server/limit';
import { clean } from '@/lib/clean';
import { WA_NUMBER } from '@/lib/config/site';
import { getRetailer } from '@/lib/server/retailer';
import { createOrder, getOrder, newOrderId, claimReq, releaseReq } from '@/lib/server/store';
import { packsFor, BULK_KG, findRetail, orderable, priceRetail } from '@/lib/data/retail';

const inr = (n) => 'Rs ' + Math.round(n).toLocaleString('en-IN');

function reply(o) {
  const text = [
    'Retailer order ' + o.id + ' from ' + o.retailer.name + (o.retailer.address ? ', ' + o.retailer.address : '') + ':', '',
    ...o.items.map((i, n) => (n + 1) + '. ' + i.name + ', ' + i.size + ' x ' + i.qty + ' = ' + inr(i.price * i.qty)),
    '', 'Total weight: ' + o.totals.weightKg + ' kg (' + (o.totals.bulk ? 'rate for 20 kg or above, delivered by us' : 'rate for below 20 kg, delivery arranged separately') + ')',
    'Order total: ' + inr(o.totals.total), ...(o.notes ? ['Notes: ' + o.notes] : []),
  ].join('\n');
  return json({ id: o.id, total: o.totals.total, whatsapp: { text, url: 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text) } });
}

// Body: { reqId, items: [{ id, grams, qty }], notes }. The browser sends no prices; they are worked out here.
export async function POST(req) {
  if (limited(req, 'retail-order', 20, 10 * 60 * 1000)) return json({ error: 'Too many orders. Please wait a few minutes.' }, 429);
  const me = await getRetailer();
  if (!me) return json({ error: 'Please log in again.', login: true }, 401);
  const b = await readJson(req, 6000);
  if (!b || !Array.isArray(b.items) || !b.items.length) return json({ error: 'Your order is empty.' }, 400);
  if (b.items.length > 40) return json({ error: 'Too many lines in one order.' }, 400);

  const merged = new Map();
  for (const it of b.items) {
    const p = findRetail(String(it?.id)), grams = Number(it?.grams), qty = Number(it?.qty);
    if (!p || !orderable(p)) return json({ error: (p ? p.name : 'An item') + ' is not available right now.' }, 400);
    if (!packsFor(p).some((k) => k.grams === grams)) return json({ error: 'Unknown pack size.' }, 400);
    if (!Number.isInteger(qty) || qty < 1 || qty > 500) return json({ error: 'Quantities must be whole numbers from 1 to 500.' }, 400);
    const k = p.id + ':' + grams; merged.set(k, { id: p.id, grams, qty: (merged.get(k)?.qty || 0) + qty });
  }
  const priced = priceRetail([...merged.values()]);
  const id = newOrderId();
  const reqId = clean(b.reqId, 60) || null;
  if (reqId) {
    const earlier = await claimReq(reqId, id).catch(() => null);
    if (earlier) { const old = await getOrder(earlier); return old && old.retailer?.username === me.username ? reply(old) : json({ error: 'Your order is already being placed. Please wait a moment.' }, 409); }
  }
  const order = {
    id, kind: 'retail', createdAt: new Date().toISOString(), status: 'placed',
    retailer: { username: me.username, name: me.name, address: me.address || '' },
    customer: { name: me.name, phone: '' },
    address: { name: me.name, line: me.address || 'Retailer order: delivery arranged on WhatsApp', city: '', state: '', pin: '' },
    notes: clean(b.notes, 200),
    items: priced.rows.map((r) => ({ id: r.id, name: r.name, size: r.grams === 1000 ? '1 kg' : r.grams + ' g', grams: r.grams, price: r.each, mrp: r.mrp, qty: r.qty })),
    totals: { mrpTotal: priced.mrpTotal, subtotal: priced.subtotal, delivery: 0, total: priced.subtotal, weightKg: priced.kg, bulk: priced.bulk },
    payment: { method: 'whatsapp', status: 'pending', razorpayOrderId: null, razorpayPaymentId: null }, shipment: null,
  };
  try { await createOrder(order); }
  catch (e) { console.error('RETAIL_ORDER_SAVE_FAILED', e.message); if (reqId) await releaseReq(reqId); return json({ error: 'We could not record your order just now. Please try again in a minute.' }, 503); }
  return reply(order);
}
