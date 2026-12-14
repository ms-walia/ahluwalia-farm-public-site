import { json } from '@/lib/server/http';
import { isAdmin } from '@/lib/server/session';
import { listOrders, storeMode } from '@/lib/server/store';
import { razorpayOn } from '@/lib/server/razorpay';
import { shiprocketOn } from '@/lib/server/shiprocket';
import { demoMode } from '@/lib/server/session';

export async function GET() {
  if (!(await isAdmin())) return json({ error: 'Not allowed' }, 401);
  return json({ orders: await listOrders(100), status: { store: storeMode(), razorpay: razorpayOn(), shiprocket: shiprocketOn(), demoLogin: demoMode() } });
}
