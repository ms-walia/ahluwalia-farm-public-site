// Shared rules for retailer orders: checking and pricing items, whether an order can still change, and the WhatsApp texts.
import { WA_NUMBER } from '@/lib/config/site';
import { packsFor, findRetail, orderable, priceRetail } from '@/lib/data/retail';

export const inr = (n) => 'Rs ' + Math.round(n).toLocaleString('en-IN');
export const FLOW = ['pending', 'confirmed', 'packed', 'shipped', 'delivered']; // what the retailer sees, in order
export const STATUS_LABEL = { pending: 'Confirmation pending', confirmed: 'Confirmed', packed: 'Packing', shipped: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };
export const stage = (o) => (['placed', 'paid'].includes(o.status) ? 'pending' : o.status); // older orders used placed / paid
export const LIVE = ['pending', 'confirmed', 'placed', 'paid']; // an order stops being editable once it is packed, shipped, delivered or cancelled
export const editable = (o) => o && o.kind === 'retail' && LIVE.includes(o.status);

// Checks raw items from the browser and prices them here. Returns { error } or { rows, priced }.
export function buildItems(raw, out = []) {
  if (!Array.isArray(raw) || !raw.length) return { error: 'Your order is empty.' };
  if (raw.length > 40) return { error: 'Too many lines in one order.' };
  const merged = new Map();
  for (const it of raw) {
    const p = findRetail(String(it?.id)), grams = Number(it?.grams), qty = Number(it?.qty);
    if (!p || !orderable(p) || out.includes(p.id)) return { error: (p ? p.name : 'An item') + ' is not available right now.' };
    if (!packsFor(p).some((k) => k.grams === grams)) return { error: 'Unknown pack size.' };
    if (!Number.isInteger(qty) || qty < 1 || qty > 500) return { error: 'Quantities must be whole numbers from 1 to 500.' };
    const k = p.id + ':' + grams; merged.set(k, { id: p.id, grams, qty: (merged.get(k)?.qty || 0) + qty });
  }
  const priced = priceRetail([...merged.values()]);
  const items = priced.rows.map((r) => ({ id: r.id, name: r.name, size: r.grams === 1000 ? '1 kg' : r.grams + ' g', grams: r.grams, price: r.each, mrp: r.mrp, qty: r.qty }));
  const totals = { mrpTotal: priced.mrpTotal, subtotal: priced.subtotal, delivery: 0, total: priced.subtotal, weightKg: priced.kg, bulk: priced.bulk };
  return { items, totals };
}

const lines = (o) => o.items.map((i, n) => (n + 1) + '. ' + i.name + ', ' + i.size + ' x ' + i.qty + ' = ' + inr(i.price * i.qty));
const who = (o) => o.retailer.name + (o.retailer.address ? ', ' + o.retailer.address : '');
const tail = (o) => ['', 'Total weight: ' + o.totals.weightKg + ' kg (' + (o.totals.bulk ? 'rate for 20 kg or above, delivered by us' : 'rate for below 20 kg, delivery arranged separately') + ')', 'Order total: ' + inr(o.totals.total), 'Payment: ' + (o.payment?.method === 'cod' ? 'Cash on delivery' : 'Online (UPI)'), ...(o.notes ? ['Notes: ' + o.notes] : [])];

export const waUrl = (text, number = WA_NUMBER) => 'https://wa.me/' + (number || '') + '?text=' + encodeURIComponent(text);
export const pack = (text, number) => ({ text, url: waUrl(text, number) });

export const textPlaced = (o) => ['Retailer order ' + o.id + ' from ' + who(o) + ':', '', ...lines(o), ...tail(o)].join('\n');
export const textRetailerEdit = (o, prevTotal) => ['Change in order ' + o.id + ' from ' + who(o) + ':', '', 'NEW ORDER', ...lines(o), ...tail(o), '', 'Earlier total was ' + inr(prevTotal) + '.'].join('\n');
export const textAdminEdit = (o, prevTotal, note) => ['Hello ' + o.retailer.name + ', we changed your order ' + o.id + ':', '', ...lines(o), ...tail(o), '', 'Earlier total was ' + inr(prevTotal) + '.', ...(note ? ['Note from us: ' + note] : []), '', 'Please open the retailer store, go to Past orders and accept or reject this change.'].join('\n');
export const textDecision = (o, accepted) => 'Order ' + o.id + ' from ' + who(o) + ': change ' + (accepted ? 'ACCEPTED' : 'REJECTED') + '. Order total: ' + inr(o.totals.total) + '.';
export const textStatus = (o, status) => 'Hello ' + o.retailer.name + ', your order ' + o.id + ' ' + ({ confirmed: 'is confirmed. Order total: ' + inr(o.totals.total) + '.', packed: 'is being packed.', shipped: 'is out for delivery.', delivered: 'has been delivered. Thank you!', cancelled: 'has been cancelled.', pending: 'is waiting for our confirmation.' }[status] || 'is now ' + status + '.');
export const textPaid = (o) => 'Hello ' + o.retailer.name + ', we have received your payment of ' + inr(o.totals.total) + ' for order ' + o.id + '. Payment confirmed. Thank you!';
export const textReply = (o, by, text) => (by === 'admin' ? 'Hello ' + o.retailer.name + ', about order ' + o.id + ': ' : 'Order ' + o.id + ' from ' + who(o) + ': ') + text;

// What a retailer is allowed to see of an order.
export const view = (o) => ({
  id: o.id, createdAt: o.createdAt, status: stage(o), statusLabel: STATUS_LABEL[stage(o)] || o.status,
  steps: o.status === 'cancelled' ? [] : FLOW.map((k, i) => ({ key: k, label: STATUS_LABEL[k], done: i <= FLOW.indexOf(stage(o)) })), total: o.totals?.total, weightKg: o.totals?.weightKg, bulk: !!o.totals?.bulk, notes: o.notes || '',
  items: (o.items || []).map((i) => ({ id: i.id, grams: i.grams, name: i.name, size: i.size, qty: i.qty })),
  payMethod: o.payment?.method === 'cod' ? 'cod' : 'upi', paid: o.payment?.status === 'paid', live: editable(o), review: o.review ? { at: o.review.at, prevTotal: o.review.prev?.totals?.total } : null,
  thread: (o.thread || []).map((t) => ({ at: t.at, by: t.by, type: t.type, text: t.text })),
});
