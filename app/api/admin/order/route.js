import { json, readJson } from '@/lib/server/http';
import { isAdmin } from '@/lib/server/session';
import { getOrder, updateOrder } from '@/lib/server/store';
import { shiprocketOn, createShipment, trackAwb } from '@/lib/server/shiprocket';

const STATUSES = ['placed', 'paid', 'packed', 'shipped', 'delivered', 'cancelled'];

// Admin actions: { id, action: 'status' | 'mark-paid' | 'ship' | 'refresh-tracking', value? }
export async function POST(req) {
  if (!(await isAdmin())) return json({ error: 'Not allowed' }, 401);
  const b = await readJson(req, 1000);
  const order = await getOrder(b?.id);
  if (!order) return json({ error: 'Order not found.' }, 404);

  if (b.action === 'status') {
    if (!STATUSES.includes(b.value)) return json({ error: 'Unknown status.' }, 400);
    return json({ order: await updateOrder(order.id, { status: b.value }) });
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
  return json({ error: 'Unknown action.' }, 400);
}
