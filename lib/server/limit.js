// Small in-memory rate limit per IP. It slows down casual abuse; for real protection add Vercel's firewall or Upstash ratelimit.
const hits = (globalThis.__afHits ||= new Map());
export function limited(req, key, max, windowMs) {
  const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  const k = key + ':' + ip, now = Date.now();
  const arr = (hits.get(k) || []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(k, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}
