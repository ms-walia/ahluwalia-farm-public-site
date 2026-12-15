import { cartStockError, outIds } from '@/lib/server/stock';
import { notifyAdmin } from '@/lib/server/push';
import { json, readJson } from '@/lib/server/http';
import { getUser } from '@/lib/server/session';
import { priceCart } from '@/lib/data/catalog';
import { checkAddress } from '@/lib/server/address';
import { clean } from '@/lib/clean';
import { quoteDelivery } from '@/lib/server/quote';
import { createOrder, getOrder, newOrderId, claimReq, releaseReq } from '@/lib/server/store';
import { razorpayOn, razorpayKeyId, createRazorpayOrder } from '@/lib/server/razorpay';
import { WA_NUMBER } from '@/lib/config/site';
import { limited } from '@/lib/server/limit';

const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

function reply(order, rz) {
  const t = order.totals, a = order.address;
  const text = [
    'Hi Ahluwalia Farm, I would like to place an order (' + order.id + '):', '',
    ...order.items.map((i, n) => (n + 1) + '. ' + i.name + ', ' + i.size + ' x ' + i.qty + ' = ' + inr(i.price * i.qty)),
    '', 'Jars at full price: ' + inr(t.mrpTotal), '10% discount: -' + inr(t.mrpTotal - t.subtotal), 'Items total: ' + inr(t.subtotal),
    'Delivery: ' + (t.delivery === 0 ? 'Free' : inr(t.delivery)), 'To pay: ' + inr(t.total), '',
    'Name: ' + a.name, 'Phone: ' + a.phone,
    'Address: ' + a.line + ', ' + a.city + ', ' + a.state + ' ' + a.pin,
    ...(order.notes ? ['Notes: ' + order.notes] : []),
  ].join('\n');
  return json({ id: order.id, total: t.total, method: order.payment.method, razorpay: rz, whatsapp: { text, url: 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text) } });
}

export async function POST(req) {
  if (limited(req, 'order', 20, 10 * 60 * 1000)) return json({ error: 'Too many orders. Please wait a few minutes.' }, 429);
  const user = await getUser();
  if (!user) return json({ error: 'Please log in to place your order.', login: true }, 401);

  const b = await readJson(req, 8000);
  if (!b) return json({ error: 'Something went wrong. Please try again.' }, 400);
  const { address, error } = checkAddress(b.address);
  if (error) return json({ error }, 400);
  let cart;
  try { cart = priceCart(b.items); } catch (e) { return json({ error: e.message }, 400); }
  { const se = cartStockError(cart.lines, await outIds()); if (se) return json({ error: se }, 409); }

  const q = await quoteDelivery({ pin: address.pin, subtotal: cart.subtotal, weightKg: cart.weightKg });
  if (!q.serviceable) return json({ error: 'Sorry, we cannot deliver to ' + address.pin + ' yet. WhatsApp us and we will try to arrange it.' }, 422);

  const method = b.method === 'online' ? 'online' : 'whatsapp';
  if (method === 'online' && !razorpayOn()) return json({ error: 'Online payment is not switched on yet. Please send the order on WhatsApp.' }, 503);

  const total = cart.subtotal + q.pay;
  const id = newOrderId();
  // Same checkout attempt sent twice (double tap, slow network retry): return the first order instead of making another.
  const reqId = clean(b.reqId, 60) || null;
  if (reqId) {
    const earlier = await claimReq(reqId, id).catch(() => null);
    if (earlier) {
      const old = await getOrder(earlier);
      if (!old || old.customer.phone !== user.phone) return json({ error: 'Your order is already being placed. Please wait a moment.' }, 409);
      const rz0 = old.payment.method === 'online' && old.payment.razorpayOrderId ? { keyId: razorpayKeyId(), orderId: old.payment.razorpayOrderId, amount: Math.round(old.totals.total * 100), currency: 'INR' } : null;
      return reply(old, rz0);
    }
  }
  const order = {
    id,
    createdAt: new Date().toISOString(),
    status: method === 'online' ? 'awaiting_payment' : 'placed',
    customer: { phone: user.phone, name: user.name },
    address,
    notes: clean(b.notes, 200),
    items: cart.lines.map(({ id, name, size, grams, price, mrp, qty }) => ({ id, name, size, grams, price, mrp, qty })),
    totals: { mrpTotal: cart.mrpTotal, subtotal: cart.subtotal, delivery: q.pay, deliveryFull: q.charge, total, weightKg: cart.weightKg },
    delivery: { source: q.source, zone: q.zone || null, courier: q.courier || null, etd: q.etd || null },
    payment: { method, status: 'pending', razorpayOrderId: null, razorpayPaymentId: null },
    shipment: null,
  };

  let rz = null;
  if (method === 'online') {
    try {
      const r = await createRazorpayOrder({ amountRupees: total, receipt: id, notes: { af_order: id } });
      order.payment.razorpayOrderId = r.id;
      rz = { keyId: razorpayKeyId(), orderId: r.id, amount: r.amount, currency: r.currency };
    } catch (e) { console.error(e.message); if (reqId) await releaseReq(reqId); return json({ error: 'We could not start the payment. Please try again or use WhatsApp.' }, 502); }
  }
  try { await createOrder(order); }
  catch (e) { console.error('ORDER_SAVE_FAILED', e.message); if (reqId) await releaseReq(reqId); return json({ error: 'We could not record your order just now. Please try again in a minute, or message us on WhatsApp.' }, 503); }
  console.log('ORDER', JSON.stringify({ id, phone: user.phone, total, method })); // no address in logs

  notifyAdmin({ title: 'New order', body: (order.customer?.name || 'Customer') + ' · Rs ' + Math.round(total).toLocaleString('en-IN'), tag: order.id });
  return reply(order, rz);
}
