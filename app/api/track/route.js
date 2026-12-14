import { json, readJson } from '@/lib/server/http';
import { getOrder } from '@/lib/server/store';
import { limited } from '@/lib/server/limit';

// Public tracking: needs the order number AND the phone number used. Returns status only, never the address.
export async function POST(req) {
  if (limited(req, 'track', 20, 10 * 60 * 1000)) return json({ error: 'Too many tries. Please wait a few minutes.' }, 429);
  const b = await readJson(req, 300);
  const order = await getOrder(String(b?.id ?? '').trim().toUpperCase());
  const phone = String(b?.phone ?? '').replace(/\D/g, '').slice(-10);
  if (!order || order.customer.phone !== phone) return json({ error: 'We could not find that order. Check the order number and phone number.' }, 404);
  return json({ id: order.id, status: order.status, createdAt: order.createdAt, total: order.totals.total, payment: order.payment.status, shipment: order.shipment ? { awb: order.shipment.awb || null, courier: order.shipment.courier || null, trackUrl: order.shipment.trackUrl || null } : null });
}
