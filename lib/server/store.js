// Order storage. Two adapters behind one interface:
//   memory  - for local testing only. Vercel runs many short-lived instances, so memory orders vanish.
//   upstash - a real database. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (free tier at upstash.com).
// To use another database later, replace the four functions at the bottom.
const mem = (globalThis.__afOrders ||= { map: new Map(), list: [] });
const URL_ = () => process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = () => process.env.UPSTASH_REDIS_REST_TOKEN;
export const storeMode = () => (URL_() && TOKEN() ? 'upstash' : 'memory');

async function redis(cmd) {
  const r = await fetch(URL_(), { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN(), 'Content-Type': 'application/json' }, body: JSON.stringify(cmd), cache: 'no-store' });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error('Order store error');
  return j.result;
}

export async function createOrder(order) {
  const o = { ...order, updatedAt: new Date().toISOString() };
  if (storeMode() === 'upstash') { await redis(['SET', 'af:order:' + o.id, JSON.stringify(o)]); await redis(['LPUSH', 'af:orders', o.id]); }
  else { mem.map.set(o.id, o); mem.list.unshift(o.id); }
  return o;
}
export async function updateOrder(id, patch) {
  const cur = await getOrder(id);
  if (!cur) return null;
  const o = { ...cur, ...patch, updatedAt: new Date().toISOString() };
  if (storeMode() === 'upstash') await redis(['SET', 'af:order:' + id, JSON.stringify(o)]);
  else mem.map.set(id, o);
  return o;
}
export async function getOrder(id) {
  if (!/^AF-[A-Z0-9]{4,20}$/.test(String(id))) return null;
  if (storeMode() === 'upstash') { const v = await redis(['GET', 'af:order:' + id]); return v ? JSON.parse(v) : null; }
  return mem.map.get(id) || null;
}
export async function listOrders(limit = 50) {
  if (storeMode() === 'upstash') {
    const ids = (await redis(['LRANGE', 'af:orders', 0, limit - 1])) || [];
    return (await Promise.all(ids.map(getOrder))).filter(Boolean);
  }
  return mem.list.slice(0, limit).map((id) => mem.map.get(id)).filter(Boolean);
}
export function newOrderId() {
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (const b of crypto.getRandomValues(new Uint8Array(8))) s += a[b % a.length];
  return 'AF-' + s;
}

// Double-tap protection. The browser sends one request id per checkout attempt.
// claimReq returns null if this request id is new (now claimed for order `id`), or the earlier order id if it was already used.
const reqs = (globalThis.__afReqs ||= new Map());
export async function claimReq(reqId, id) {
  if (storeMode() === 'upstash') {
    const fresh = await redis(['SET', 'af:req:' + reqId, id, 'NX', 'EX', 86400]);
    return fresh === null ? await redis(['GET', 'af:req:' + reqId]) : null;
  }
  if (reqs.has(reqId)) return reqs.get(reqId);
  reqs.set(reqId, id);
  if (reqs.size > 2000) reqs.delete(reqs.keys().next().value);
  return null;
}
export async function releaseReq(reqId) {
  if (storeMode() === 'upstash') await redis(['DEL', 'af:req:' + reqId]).catch(() => {});
  else reqs.delete(reqId);
}
