import { json } from '@/lib/server/http';
import { limited } from '@/lib/server/limit';
import { clean, validPin } from '@/lib/clean';

// Pincode -> city and state, using the India Post pincode directory.
// The only place the website talks to the postal service. Success: { city, state }.
// Failure: { error } with 400 (bad pincode), 404 (not found), 429 (too many) or 503 (service down: customer types city and state).
export async function GET(req) {
  if (limited(req, 'pincode', 40, 10 * 60 * 1000)) return json({ error: 'Too many lookups. Please wait a few minutes or type the city and state.' }, 429);
  const pin = clean(new URL(req.url).searchParams.get('pin'), 6);
  if (!validPin(pin)) return json({ error: 'Invalid pincode' }, 400);
  const down = () => json({ error: 'Pincode lookup is not available right now. Please type the city and state.' }, 503);
  try {
    const r = await fetch('https://api.postalpincode.in/pincode/' + pin, { signal: AbortSignal.timeout(5000), next: { revalidate: 86400 } });
    if (!r.ok) return down();
    const d = await r.json();
    const o = d?.[0]?.PostOffice?.[0];
    if (!o) return d?.[0]?.Status === 'Error' || d?.[0]?.PostOffice === null ? json({ error: 'Pincode not found' }, 404) : down();
    return json({ city: clean(o.District, 60), state: clean(o.State, 60) });
  } catch (e) {
    console.error('pincode lookup failed:', e?.name || e);
    return down();
  }
}
