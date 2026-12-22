import { json } from '@/lib/server/http';
import { limited } from '@/lib/server/limit';
import { clean } from '@/lib/clean';
import { STATES } from '@/lib/data/states';
import { SITE_URL } from '@/lib/config/site';

// "Use my current location": the browser sends its coordinates, we ask OpenStreetMap (Nominatim, free, no key) which address that is.
// Success: { line, city, state, pin } (any part may be empty). Failure: { error }.
// Nominatim's rules: identify ourselves, keep requests low. The rate limit below keeps us well inside them.
export async function GET(req) {
  if (limited(req, 'reverse', 12, 10 * 60 * 1000)) return json({ error: 'Too many tries. Please type your address.' }, 429);
  const q = new URL(req.url).searchParams;
  const lat = Number(q.get('lat')), lon = Number(q.get('lon'));
  // India only (roughly): stops the box being used as a general lookup for anywhere in the world.
  if (!(lat >= 6 && lat <= 38 && lon >= 68 && lon <= 98)) return json({ error: 'We can only use locations in India. Please type your address.' }, 400);
  const down = () => json({ error: 'Location lookup is not available right now. Please type your address.' }, 503);
  try {
    const r = await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=en&lat=' + lat.toFixed(6) + '&lon=' + lon.toFixed(6), {
      headers: { 'User-Agent': 'AhluwaliaFarm-website/1.0 (' + SITE_URL + ')' }, signal: AbortSignal.timeout(6000), cache: 'no-store',
    });
    if (!r.ok) return down();
    const a = (await r.json())?.address;
    if (!a) return json({ error: 'We could not find an address for this spot. Please type it.' }, 404);
    const state = STATES.find((s) => s.toLowerCase() === String(a.state || '').toLowerCase()) || '';
    const line = [a.house_number, a.building, a.road, a.neighbourhood || a.suburb || a.hamlet].filter(Boolean).join(', ');
    const city = a.city || a.town || a.village || a.city_district || a.county || a.state_district || '';
    const pin = /^\d{6}$/.test(String(a.postcode || '').replace(/\s/g, '')) ? String(a.postcode).replace(/\s/g, '') : '';
    return json({ line: clean(line, 200), city: clean(city, 60), state, pin });
  } catch (e) {
    console.error('reverse lookup failed:', e?.name || e);
    return down();
  }
}
