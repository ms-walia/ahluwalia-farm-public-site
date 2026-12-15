import { json, readJson } from '@/lib/server/http';
import { getRetailer } from '@/lib/server/retailer';
import { saveSub, removeSub } from '@/lib/server/store';
import { pushOn, publicKey, notifyRetailer } from '@/lib/server/push';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await getRetailer())) return json({ error: 'Please log in again.' }, 401);
  return json({ enabled: pushOn(), publicKey: publicKey() });
}

// { action: 'subscribe' | 'unsubscribe' | 'test', subscription? } for the logged-in retailer's phone
export async function POST(req) {
  const me = await getRetailer();
  if (!me) return json({ error: 'Please log in again.' }, 401);
  if (!pushOn()) return json({ error: 'Notifications are not set up yet.' }, 503);
  const b = await readJson(req, 4000);
  const sub = b?.subscription;
  const valid = sub && typeof sub.endpoint === 'string' && sub.endpoint.startsWith('https://') && sub.endpoint.length < 600 && sub.keys && typeof sub.keys.p256dh === 'string' && typeof sub.keys.auth === 'string';
  if (b?.action === 'subscribe') { if (!valid) return json({ error: 'That phone sent an invalid subscription.' }, 400); await saveSub({ endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth }, r: me.username }); return json({ ok: true }); }
  if (b?.action === 'unsubscribe') { if (typeof sub?.endpoint === 'string') await removeSub(sub.endpoint); return json({ ok: true }); }
  if (b?.action === 'test') { const r = await notifyRetailer(me.username, { title: 'Ahluwalia Farm', body: 'Notifications are working.', tag: 'test' }); return json({ ok: true, sent: r.sent }); }
  return json({ error: 'Unknown action.' }, 400);
}
