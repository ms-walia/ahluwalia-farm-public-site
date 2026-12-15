import { outIds } from '@/lib/server/stock';
import { notifyAdmin } from '@/lib/server/push';
import { json, readJson } from '@/lib/server/http';
import { limited } from '@/lib/server/limit';
import { clean } from '@/lib/clean';
import { getRetailer } from '@/lib/server/retailer';
import { getOrder, updateOrder } from '@/lib/server/store';
import { buildItems, editable, pack, view, textRetailerEdit, textDecision, textReply } from '@/lib/server/retailOrders';

const note = (by, type, text) => ({ at: new Date().toISOString(), by, type, text });

// A retailer works on one of their own orders: { action: 'edit' | 'accept' | 'reject' | 'reply', items?, notes?, text? }
export async function POST(req, { params }) {
  if (limited(req, 'retail-edit', 40, 10 * 60 * 1000)) return json({ error: 'Too many changes. Please wait a few minutes.' }, 429);
  const me = await getRetailer();
  if (!me) return json({ error: 'Please log in again.', login: true }, 401);
  const o = await getOrder((await params).id);
  if (!o || o.kind !== 'retail' || o.retailer?.username !== me.username) return json({ error: 'Order not found.' }, 404);
  const b = await readJson(req, 6000);
  if (!b) return json({ error: 'Bad request.' }, 400);
  const thread = o.thread || [];

  if (b.action === 'edit') {
    if (!editable(o)) return json({ error: 'This order is already being packed, so it cannot be changed. Message us on WhatsApp.' }, 409);
    if (o.review) return json({ error: 'We changed this order. Please accept or reject our change first.' }, 409);
    const built = buildItems(b.items, await outIds());
    if (built.error) return json({ error: built.error }, 400);
    const next = await updateOrder(o.id, { items: built.items, totals: built.totals, notes: clean(b.notes, 200), revision: (o.revision || 0) + 1, thread: [...thread, note('retailer', 'edit', 'Order changed. New total: ₹' + Math.round(built.totals.total).toLocaleString('en-IN'))] });
    notifyAdmin({ title: 'Order changed', body: o.retailer.name + ' changed ' + o.id + '. New total Rs ' + Math.round(next.totals.total).toLocaleString('en-IN'), tag: o.id });
    return json({ order: view(next), whatsapp: pack(textRetailerEdit(next, o.totals.total)) });
  }
  if (b.action === 'accept' || b.action === 'reject') {
    if (!o.review) return json({ error: 'There is no change waiting for you.' }, 409);
    const ok = b.action === 'accept';
    const patch = ok ? { review: null } : { review: null, items: o.review.prev.items, totals: o.review.prev.totals, notes: o.review.prev.notes || '', revision: (o.revision || 0) + 1 };
    const next = await updateOrder(o.id, { ...patch, thread: [...thread, note('retailer', ok ? 'accepted' : 'rejected', ok ? 'Retailer accepted our change' : 'Retailer rejected our change. The earlier order is back.')] });
    notifyAdmin({ title: ok ? 'Change accepted' : 'Change rejected', body: o.retailer.name + ' ' + (ok ? 'accepted' : 'rejected') + ' your change to ' + o.id, tag: o.id });
    return json({ order: view(next), whatsapp: pack(textDecision(next, ok)) });
  }
  if (b.action === 'reply') {
    const text = clean(b.text, 300);
    if (!text) return json({ error: 'Write a message first.' }, 400);
    const next = await updateOrder(o.id, { thread: [...thread, note('retailer', 'reply', text)] });
    notifyAdmin({ title: 'Message from ' + o.retailer.name, body: text.slice(0, 100), tag: o.id });
    return json({ order: view(next), whatsapp: pack(textReply(next, 'retailer', text)) });
  }
  return json({ error: 'Unknown action.' }, 400);
}
