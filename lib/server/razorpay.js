// Razorpay. Switched OFF until RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are set.
// The key id is public (the browser needs it); the key secret and webhook secret stay on the server.
import crypto from 'node:crypto';

export const razorpayOn = () => !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
export const razorpayKeyId = () => process.env.RAZORPAY_KEY_ID || '';

export async function createRazorpayOrder({ amountRupees, receipt, notes }) {
  const auth = Buffer.from(process.env.RAZORPAY_KEY_ID + ':' + process.env.RAZORPAY_KEY_SECRET).toString('base64');
  const r = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: Math.round(amountRupees * 100), currency: 'INR', receipt, notes }),
    cache: 'no-store',
  });
  const j = await r.json();
  if (!r.ok) throw new Error('Razorpay: ' + (j.error?.description || r.status));
  return j; // { id, amount, currency, ... }
}

const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

// Checkout success: signature = HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, key_secret)
export function verifyPayment(orderId, paymentId, signature) {
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(orderId + '|' + paymentId).digest('hex');
  return safeEq(expected, signature);
}
// Webhook: signature = HMAC_SHA256(raw request body, webhook secret)
export function verifyWebhook(rawBody, signature) {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) return false;
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest('hex');
  return safeEq(expected, signature || '');
}
