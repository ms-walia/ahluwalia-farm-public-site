import { createHash } from 'node:crypto';
// Order storage. Two adapters behind one interface:
//   memory  - for local testing only. Vercel runs many short-lived instances, so memory orders vanish.
//   mysql   - your Hostinger MySQL database. Set MYSQL_HOST (usually localhost), MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE. Tables are created automatically.
//   upstash - a real database. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (free tier at upstash.com).
// To use another database later, replace the four functions at the bottom.
const mem = (globalThis.__afOrders ||= { map: new Map(), list: [] });
const URL_ = () => process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = () => process.env.UPSTASH_REDIS_REST_TOKEN;
export const storeMode = () => (process.env.MYSQL_DATABASE && process.env.MYSQL_USER ? 'mysql' : URL_() && TOKEN() ? 'upstash' : 'memory');

// ---- MySQL (Hostinger) ----
let pool = globalThis.__afPool, ready = globalThis.__afReady;
async function db() {
  if (!pool) {
    const { createPool } = await import('mysql2/promise');
    pool = globalThis.__afPool = createPool({ host: process.env.MYSQL_HOST || 'localhost', port: Number(process.env.MYSQL_PORT) || 3306, user: process.env.MYSQL_USER, password: process.env.MYSQL_PASSWORD || '', database: process.env.MYSQL_DATABASE, connectionLimit: 5, connectTimeout: 8000, charset: 'utf8mb4', timezone: 'Z' });
  }
  if (!ready) {
    ready = globalThis.__afReady = (async () => {
      await pool.query('CREATE TABLE IF NOT EXISTS af_orders (id VARCHAR(24) NOT NULL PRIMARY KEY, created_at DATETIME(3) NOT NULL, updated_at DATETIME(3) NOT NULL, data LONGTEXT NOT NULL, KEY idx_created (created_at)) CHARACTER SET utf8mb4');
      await pool.query('CREATE TABLE IF NOT EXISTS af_push (id CHAR(64) NOT NULL PRIMARY KEY, data TEXT NOT NULL, created_at DATETIME NOT NULL) CHARACTER SET utf8mb4');
      await pool.query('CREATE TABLE IF NOT EXISTS af_kv (k VARCHAR(64) NOT NULL PRIMARY KEY, v TEXT NOT NULL) CHARACTER SET utf8mb4');
      await pool.query('CREATE TABLE IF NOT EXISTS af_reqs (req_id VARCHAR(64) NOT NULL PRIMARY KEY, order_id VARCHAR(24) NOT NULL, created_at DATETIME NOT NULL) CHARACTER SET utf8mb4');
    })().catch((e) => { globalThis.__afReady = ready = null; throw e; });
  }
  await ready;
  return pool;
}

async function redis(cmd) {
  const r = await fetch(URL_(), { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN(), 'Content-Type': 'application/json' }, body: JSON.stringify(cmd), cache: 'no-store' });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error('Order store error');
  return j.result;
}

export async function createOrder(order) {
  const o = { ...order, updatedAt: new Date().toISOString() };
  if (storeMode() === 'mysql') { await (await db()).query('INSERT INTO af_orders (id, created_at, updated_at, data) VALUES (?, NOW(3), NOW(3), ?)', [o.id, JSON.stringify(o)]); }
  else if (storeMode() === 'upstash') { await redis(['SET', 'af:order:' + o.id, JSON.stringify(o)]); await redis(['LPUSH', 'af:orders', o.id]); }
  else { mem.map.set(o.id, o); mem.list.unshift(o.id); }
  return o;
}
export async function updateOrder(id, patch) {
  const cur = await getOrder(id);
  if (!cur) return null;
  const o = { ...cur, ...patch, updatedAt: new Date().toISOString() };
  if (storeMode() === 'mysql') await (await db()).query('UPDATE af_orders SET data = ?, updated_at = NOW(3) WHERE id = ?', [JSON.stringify(o), id]);
  else if (storeMode() === 'upstash') await redis(['SET', 'af:order:' + id, JSON.stringify(o)]);
  else mem.map.set(id, o);
  return o;
}
export async function getOrder(id) {
  if (!/^AF-[A-Z0-9]{4,20}$/.test(String(id))) return null;
  if (storeMode() === 'mysql') { const [rows] = await (await db()).query('SELECT data FROM af_orders WHERE id = ?', [id]); return rows[0] ? JSON.parse(rows[0].data) : null; }
  if (storeMode() === 'upstash') { const v = await redis(['GET', 'af:order:' + id]); return v ? JSON.parse(v) : null; }
  return mem.map.get(id) || null;
}
export async function listOrders(limit = 50) {
  if (storeMode() === 'mysql') { const [rows] = await (await db()).query('SELECT data FROM af_orders ORDER BY created_at DESC LIMIT ?', [Math.max(1, Math.min(500, Number(limit) || 50))]); return rows.map((r) => JSON.parse(r.data)); }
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
  if (storeMode() === 'mysql') {
    const q = await db();
    await q.query('DELETE FROM af_reqs WHERE created_at < NOW() - INTERVAL 1 DAY');
    const [r] = await q.query('INSERT IGNORE INTO af_reqs (req_id, order_id, created_at) VALUES (?, ?, NOW())', [reqId, id]);
    if (r.affectedRows) return null;
    const [rows] = await q.query('SELECT order_id FROM af_reqs WHERE req_id = ?', [reqId]);
    return rows[0]?.order_id || null;
  }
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
  if (storeMode() === 'mysql') { await (await db()).query('DELETE FROM af_reqs WHERE req_id = ?', [reqId]).catch(() => {}); return; }
  if (storeMode() === 'upstash') await redis(['DEL', 'af:req:' + reqId]).catch(() => {});
  else reqs.delete(reqId);
}

// For the admin health check: can the site reach the database right now? Returns only a short reason, never the password.
export async function pingStore() {
  const mode = storeMode();
  if (mode === 'memory') return { mode, ok: true, note: 'No database set. Orders are kept in memory and are lost on restart.' };
  try {
    if (mode === 'mysql') { const q = await db(); await q.query('SELECT 1'); const [r] = await q.query('SELECT COUNT(*) AS n FROM af_orders'); return { mode, ok: true, orders: r[0].n }; }
    await listOrders(1); return { mode, ok: true };
  } catch (e) { return { mode, ok: false, code: e.code || null, message: String(e.message || e).slice(0, 200), host: mode === 'mysql' ? process.env.MYSQL_HOST || 'localhost' : undefined }; }
}

// ---- phone notification subscriptions (admin devices) ----
const subId = (endpoint) => createHash('sha256').update(endpoint).digest('hex');
const pushMem = (globalThis.__afPush = globalThis.__afPush || new Map());
export async function saveSub(sub) {
  const id = subId(sub.endpoint), data = JSON.stringify(sub);
  if (storeMode() === 'mysql') await (await db()).query('INSERT INTO af_push (id, data, created_at) VALUES (?, ?, NOW()) ON DUPLICATE KEY UPDATE data = VALUES(data)', [id, data]);
  else if (storeMode() === 'upstash') await redis(['HSET', 'af:push', id, data]);
  else pushMem.set(id, data);
}
export async function removeSub(endpoint) {
  const id = subId(endpoint);
  if (storeMode() === 'mysql') await (await db()).query('DELETE FROM af_push WHERE id = ?', [id]);
  else if (storeMode() === 'upstash') await redis(['HDEL', 'af:push', id]);
  else pushMem.delete(id);
}
export async function listSubs() {
  if (storeMode() === 'mysql') { const [rows] = await (await db()).query('SELECT data FROM af_push'); return rows.map((r) => JSON.parse(r.data)); }
  if (storeMode() === 'upstash') { const a = (await redis(['HGETALL', 'af:push'])) || []; const out = []; for (let i = 1; i < a.length; i += 2) out.push(JSON.parse(a[i])); return out; }
  return [...pushMem.values()].map((d) => JSON.parse(d));
}

// ---- small settings kept by the admin (for example which products are out of stock) ----
const kvMem = (globalThis.__afKv = globalThis.__afKv || new Map());
export async function kvGet(k) {
  if (storeMode() === 'mysql') { const [r] = await (await db()).query('SELECT v FROM af_kv WHERE k = ?', [k]); return r[0] ? JSON.parse(r[0].v) : null; }
  if (storeMode() === 'upstash') { const v = await redis(['HGET', 'af:kv', k]); return v ? JSON.parse(v) : null; }
  return kvMem.has(k) ? JSON.parse(kvMem.get(k)) : null;
}
export async function kvSet(k, val) {
  const v = JSON.stringify(val);
  if (storeMode() === 'mysql') await (await db()).query('INSERT INTO af_kv (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)', [k, v]);
  else if (storeMode() === 'upstash') await redis(['HSET', 'af:kv', k, v]);
  else kvMem.set(k, v);
}
