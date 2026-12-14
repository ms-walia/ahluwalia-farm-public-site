import { json } from '@/lib/server/http';
import { razorpayOn } from '@/lib/server/razorpay';
// What the browser may know: whether online payment is switched on. No keys, no secrets.
export async function GET() { return json({ onlinePayment: razorpayOn() }); }
