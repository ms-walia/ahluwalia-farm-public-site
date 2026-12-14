import { json, readJson } from '@/lib/server/http';
import { getUser } from '@/lib/server/session';
import { getOrder, updateOrder } from '@/lib/server/store';
import { razorpayOn, verifyPayment } from '@/lib/server/razorpay';

// Called by the browser after Razorpay checkout succeeds. We trust only the signature, never the browser's word.
export async function POST(req) {
  if (!razorpayOn()) return json({ error: 'Online payment is not switched on.' }, 503);
  const user = await getUser();
  if (!user) return json({ error: 'Please log in.' }, 401);
  const b = await readJson(req, 2000);
  const order = await getOrder(b?.orderId);
  if (!order || order.customer.phone !== user.phone) return json({ error: 'Order not found.' }, 404);
  if (order.payment.razorpayOrderId !== b.razorpay_order_id) return json({ error: 'Payment does not match this order.' }, 400);
  if (!verifyPayment(b.razorpay_order_id, b.razorpay_payment_id, b.razorpay_signature)) return json({ error: 'Payment could not be verified.' }, 400);
  await updateOrder(order.id, { status: 'paid', payment: { ...order.payment, status: 'paid', razorpayPaymentId: String(b.razorpay_payment_id) } });
  return json({ ok: true });
}
