import { json } from '@/lib/server/http';
import { getOrder, updateOrder } from '@/lib/server/store';
import { verifyWebhook } from '@/lib/server/razorpay';

// Razorpay -> us. In the Razorpay dashboard add a webhook to https://YOUR-DOMAIN/api/payment/webhook
// for the events payment.captured and order.paid, with the same secret as RAZORPAY_WEBHOOK_SECRET.
// This is the safety net for customers who pay and then close the browser before we hear back.
export async function POST(req) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get('x-razorpay-signature'))) return json({ error: 'bad signature' }, 400);
  let ev; try { ev = JSON.parse(raw); } catch { return json({ error: 'bad body' }, 400); }
  const pay = ev?.payload?.payment?.entity;
  const ord = ev?.payload?.order?.entity;
  const afId = pay?.notes?.af_order || ord?.notes?.af_order || ord?.receipt;
  if (['payment.captured', 'order.paid'].includes(ev.event) && afId) {
    const order = await getOrder(afId);
    if (order && order.payment.status !== 'paid') {
      await updateOrder(order.id, { status: 'paid', payment: { ...order.payment, status: 'paid', razorpayPaymentId: pay?.id || order.payment.razorpayPaymentId } });
    }
  }
  return json({ ok: true });
}
