// Shiprocket. Switched OFF until SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD (an API user, not your main login) are set.
// Written from Shiprocket's public API reference and NOT yet tested against a live account: test with one order first.
export const shiprocketOn = () => !!(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);
const BASE = 'https://apiv2.shiprocket.in/v1/external';
const cache = (globalThis.__srToken ||= { token: null, at: 0 });

async function token() {
  if (cache.token && Date.now() - cache.at < 8 * 864e5) return cache.token; // tokens last ~10 days
  const r = await fetch(BASE + '/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
    body: JSON.stringify({ email: process.env.SHIPROCKET_EMAIL, password: process.env.SHIPROCKET_PASSWORD }),
  });
  const j = await r.json();
  if (!r.ok || !j.token) throw new Error('Shiprocket login failed. Check the API user email and password.');
  cache.token = j.token; cache.at = Date.now();
  return j.token;
}
async function sr(path, init = {}) {
  const t = await token();
  const r = await fetch(BASE + path, { ...init, cache: 'no-store', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...(init.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) cache.token = null;
  if (!r.ok) throw new Error('Shiprocket: ' + (j.message || r.status));
  return j;
}

// Can we deliver to this pincode, and what does the cheapest courier cost? Returns null if not serviceable.
export async function serviceability({ pin, weightKg, cod = false }) {
  const pickup = process.env.SHIPROCKET_PICKUP_PINCODE;
  if (!pickup) throw new Error('SHIPROCKET_PICKUP_PINCODE is not set.');
  const q = new URLSearchParams({ pickup_postcode: pickup, delivery_postcode: String(pin), weight: String(Math.max(0.5, weightKg)), cod: cod ? '1' : '0' });
  const j = await sr('/courier/serviceability/?' + q);
  const list = j?.data?.available_courier_companies || [];
  if (!list.length) return null;
  const best = list.reduce((a, b) => (Number(b.rate) < Number(a.rate) ? b : a));
  return { charge: Math.round(Number(best.rate)), courier: best.courier_name, etd: best.etd || null };
}

// Creates the order in Shiprocket (they then assign a courier / AWB from the panel or by API).
export async function createShipment(o) {
  const a = o.address, d = new Date(o.createdAt);
  const pad = (n) => String(n).padStart(2, '0');
  const body = {
    order_id: o.id,
    order_date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
    pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION || 'Primary',
    billing_customer_name: a.name, billing_last_name: '',
    billing_address: a.line, billing_city: a.city, billing_pincode: a.pin, billing_state: a.state, billing_country: 'India',
    billing_email: process.env.SHIPROCKET_FALLBACK_EMAIL || 'ahluwaliafarm@gmail.com', billing_phone: a.phone,
    shipping_is_billing: true,
    order_items: o.items.map((i) => ({ name: i.name + ' ' + i.size, sku: i.id, units: i.qty, selling_price: i.price })),
    payment_method: o.payment.status === 'paid' ? 'Prepaid' : 'COD',
    sub_total: o.totals.subtotal + o.totals.delivery,
    length: 20, breadth: 15, height: 15, // placeholder box size: set the real packed size in .env or here
    weight: Math.max(0.5, Math.round(o.totals.weightKg * 10) / 10),
  };
  const j = await sr('/orders/create/adhoc', { method: 'POST', body: JSON.stringify(body) });
  return { shiprocketOrderId: j.order_id, shipmentId: j.shipment_id, status: j.status || 'NEW' };
}

export async function trackAwb(awb) {
  const j = await sr('/courier/track/awb/' + encodeURIComponent(awb));
  const t = j?.tracking_data;
  return { status: t?.shipment_status_text || t?.track_status || null, url: t?.track_url || null, etd: t?.etd || null };
}
