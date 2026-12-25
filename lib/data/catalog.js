// The only place prices live. The browser sends item ids and quantities; the server prices them here.
export const DISCOUNT = 0.10;            // 10% jar discount
export const FREE_DELIVERY_AT = 1000;    // items total (after discount) for free delivery
export const PACKAGING_GRAMS = 350;      // glass jar + box, added per jar for shipping weight
export const MAX_QTY = 50;

export const SIZES = { 250: '250g', 500: '500g', 1000: '1kg' };

export const HONEY = {
  multiflora: { name: 'Multiflora',      mrp: { 250: 399, 500: 699,  1000: 1249 } },
  mustard:    { name: 'Mustard',         mrp: { 250: 399, 500: 699 } },
  jamun:      { name: 'Jamun',           mrp: { 250: 499, 500: 899 } },
  ajwain:     { name: 'Ajwain',          mrp: { 250: 499, 500: 899 } },
  kashmiri:   { name: 'Kashmiri Acacia', mrp: { 250: 699, 500: 1199 } },
  blackforest: { name: 'Black Forest',   mrp: { 250: 599, 500: 1099 } },
};

export const discounted = (mrp) => Math.round(mrp * (1 - DISCOUNT));

// "honey-jamun-500" -> product line, or null if the id is not one we sell.
export function lookup(id) {
  const m = /^honey-([a-z]+)-(250|500|1000)$/.exec(String(id));
  if (!m) return null;
  const h = HONEY[m[1]];
  if (!h) return null;
  const grams = Number(m[2]);
  const mrp = h.mrp[grams];
  if (!mrp) return null; // this size is not sold for this honey (1kg is Multiflora only)
  return { id: String(id), name: h.name + ' honey', size: SIZES[grams], grams, mrp, price: discounted(mrp) };
}

// items: [{ id, qty }] from the browser. Returns trusted lines and totals, or throws a readable Error.
export function priceCart(items) {
  if (!Array.isArray(items) || !items.length) throw new Error('Your cart is empty.');
  if (items.length > 30) throw new Error('Too many different items in the cart.');
  const merged = new Map();
  for (const raw of items) {
    const line = lookup(raw && raw.id);
    if (!line) throw new Error('One of the items in your cart is no longer available.');
    const qty = Math.floor(Number(raw.qty));
    if (!(qty >= 1)) throw new Error('Quantity must be at least 1.');
    merged.set(line.id, { ...line, qty: Math.min(MAX_QTY, (merged.get(line.id)?.qty || 0) + qty) });
  }
  const lines = [...merged.values()].map((l) => ({ ...l, total: l.price * l.qty }));
  const subtotal = lines.reduce((t, l) => t + l.total, 0);
  const mrpTotal = lines.reduce((t, l) => t + l.mrp * l.qty, 0);
  const weightKg = lines.reduce((t, l) => t + l.qty * (l.grams + PACKAGING_GRAMS), 0) / 1000;
  return { lines, subtotal, mrpTotal, weightKg };
}
