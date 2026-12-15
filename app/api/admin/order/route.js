import { notifyRetailer } from '@/lib/server/push';
import { json, readJson } from '@/lib/server/http';
import { isAdmin } from '@/lib/server/session';
import { getOrder, updateOrder } from '@/lib/server/store';
import { shiprocketOn, createShipment, trackAwb } from '@/lib/server/shiprocket';
import { clean } from '@/lib/clean';
import { buildItems, editable, pack, textAdminEdit, textReply, textStatus, textPaid, STATUS_LABEL } from '@/lib/server/retailOrders';

const STATUSES = ['placed', 'paid', 'pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
const entry = (type, text) => ({ at: new Date().toISOString(), by: 'admin', type, text });

// Admin actions: { id, action: 'status' | 'mark-paid' | 'ship' | 'refresh-tracking', value? }
export async function POST(req) {
  if (!(await isAdmin())) return json({ error: 'Not allowed' }, 401);
  const b = await readJson(req, 6000);
  const order = await getOrder(b?.id);
  if (!order) return json({ error: 'Order not found.' }, 404);

  if (b.action === 'status') {
    if (!STATUSES.includes(b.value)) return json({ error: 'Unknown status.' }, 400);
    if (order.kind === 'retail') { // each step is also written in the retailer's conversation and comes with a WhatsApp message
      const next = await updateOrder(order.id, { status: b.value, thread: [...(order.thread || []), entry('status', 'Order status: ' + (STATUS_LABEL[b.value] || b.value))] });
      notifyRetailer(order.retailer.username, { title: 'Order ' + (STATUS_LABEL[b.value] || b.value), body: 'Your order ' + order.id + ': ' + (STATUS_LABEL[b.value] || b.value), tag: order.id });
      return json({ order: next, whatsapp: pack(textStatus(next, b.value), null) });
    }
    return json({ order: await updateOrder(order.id, { status: b.value }) });
  }
  if (b.action === 'mark-paid' && order.kind === 'retail') { // payment is separate from the order steps
    const next = await updateOrder(order.id, { payment: { ...order.payment, status: 'paid' }, thread: [...(order.thread || []), entry('payment', 'Payment confirmed')] });
    notifyRetailer(order.retailer.username, { title: 'Payment confirmed', body: 'We received your payment for order ' + order.id + '. Thank you!', tag: order.id });
    return json({ order: next, whatsapp: pack(textPaid(next), null) });
  }
  if (b.action === 'mark-paid') { // for WhatsApp orders paid by UPI / bank transfer outside the site
    return json({ order: await updateOrder(order.id, { status: 'paid', payment: { ...order.payment, status: 'paid' } }) });
  }
  if (b.action === 'ship') {
    if (!shiprocketOn()) return json({ error: 'Shiprocket is not connected yet. Add SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD.' }, 503);
    if (order.shipment?.shiprocketOrderId) return json({ error: 'A shipment already exists for this order.' }, 409);
    try {
      const s = await createShipment(order);
      return json({ order: await updateOrder(order.id, { status: 'packed', shipment: { ...s, awb: null, courier: null, trackUrl: null } }) });
    } catch (e) { return json({ error: e.message }, 502); }
  }
  if (b.action === 'refresh-tracking') {
    const awb = order.shipment?.awb;
    if (!shiprocketOn() || !awb) return json({ error: 'Add the AWB number first (and connect Shiprocket).' }, 400);
    try { const t = await trackAwb(awb); return json({ order: await updateOrder(order.id, { shipment: { ...order.shipment, trackUrl: t.url, trackStatus: t.status } }) }); }
    catch (e) { return json({ error: e.message }, 502); }
  }
  if (b.action === 'set-awb') {
    const awb = String(b.value ?? '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 40);
    return json({ order: await updateOrder(order.id, { shipment: { ...(order.shipment || {}), awb: awb || null, courier: String(b.courier ?? '').slice(0, 40) || null } }) });
  }
  const note = (type, text) => ({ at: new Date().toISOString(), by: 'admin', type, text });
  if (b.action === 'retail-edit') { // change a live retailer order; the retailer then accepts or rejects it
    if (order.kind !== 'retail') return json({ error: 'Only retailer orders can be edited here.' }, 400);
    if (!editable(order)) return json({ error: 'This order is already packed or closed, so it cannot be changed.' }, 409);
    if (order.review) return json({ error: 'Your earlier change is still waiting for the retailer to accept or reject it.' }, 409);
    const built = buildItems(b.items);
    if (built.error) return json({ error: built.error }, 400);
    const text = clean(b.note, 300);
    const next = await updateOrder(order.id, {
      items: built.items, totals: built.totals, revision: (order.revision || 0) + 1,
      review: { at: new Date().toISOString(), prev: { items: order.items, totals: order.totals, notes: order.notes || '' } },
      thread: [...(order.thread || []), note('admin_edit', 'We changed the order. New total: ₹' + Math.round(built.totals.total).toLocaleString('en-IN') + (text ? '. ' + text : ''))],
    });
    notifyRetailer(order.retailer.username, { title: 'Your order was changed', body: 'We changed order ' + order.id + '. Please accept or reject the change.', tag: order.id });
    return json({ order: next, whatsapp: pack(textAdminEdit(next, order.totals.total, text), null) });
  }
  if (b.action === 'reply') {
    if (order.kind !== 'retail') return json({ error: 'Only retailer orders have a conversation.' }, 400);
    const text = clean(b.text, 300);
    if (!text) return json({ error: 'Write a message first.' }, 400);
    const next = await updateOrder(order.id, { thread: [...(order.thread || []), note('reply', text)] });
    notifyRetailer(order.retailer.username, { title: 'Message from Ahluwalia Farm', body: text.slice(0, 100), tag: order.id });
    return json({ order: next, whatsapp: pack(textReply(next, 'admin', text), null) });
  }
  return json({ error: 'Unknown action.' }, 400);
}
