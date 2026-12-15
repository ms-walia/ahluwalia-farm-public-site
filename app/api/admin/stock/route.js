import { json, readJson } from '@/lib/server/http';
import { isAdmin } from '@/lib/server/session';
import { STOCK_ITEMS, outIds, setInStock } from '@/lib/server/stock';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return json({ error: 'Not allowed' }, 401);
  const out = await outIds();
  return json({ items: STOCK_ITEMS.map((i) => ({ ...i, inStock: !out.includes(i.id) })) });
}
// { id, inStock }
export async function POST(req) {
  if (!(await isAdmin())) return json({ error: 'Not allowed' }, 401);
  const b = await readJson(req, 500);
  if (!b || typeof b.id !== 'string' || typeof b.inStock !== 'boolean') return json({ error: 'Bad request.' }, 400);
  try { const out = await setInStock(b.id, b.inStock); return json({ ok: true, out }); } catch (e) { return json({ error: e.message }, 400); }
}
