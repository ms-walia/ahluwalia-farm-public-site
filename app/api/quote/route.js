import { cartStockError, outIds } from '@/lib/server/stock';
import { json, readJson } from '@/lib/server/http';
import { priceCart } from '@/lib/data/catalog';
import { validPin } from '@/lib/clean';
import { quoteDelivery } from '@/lib/server/quote';
import { limited } from '@/lib/server/limit';

// Totals and delivery charge, always worked out on the server from the item ids and quantities.
export async function POST(req) {
  if (limited(req, 'quote', 60, 10 * 60 * 1000)) return json({ error: 'Too many requests.' }, 429);
  const b = await readJson(req, 4000);
  if (!b || !validPin(b.pin)) return json({ error: 'Enter a valid 6-digit pincode.' }, 400);
  let cart;
  try { cart = priceCart(b.items); } catch (e) { return json({ error: e.message }, 400); }
  { const se = cartStockError(cart.lines, await outIds()); if (se) return json({ error: se }, 409); }
  const q = await quoteDelivery({ pin: String(b.pin).trim(), subtotal: cart.subtotal, weightKg: cart.weightKg });
  return json({ subtotal: cart.subtotal, mrpTotal: cart.mrpTotal, weightKg: cart.weightKg, delivery: q, total: cart.subtotal + q.pay });
}
