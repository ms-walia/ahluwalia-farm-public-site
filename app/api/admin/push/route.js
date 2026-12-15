import { json, readJson } from '@/lib/server/http';
import { isAdmin } from '@/lib/server/session';
import { saveSub, removeSub } from '@/lib/server/store';
import { pushOn, publicKey, notifyAdmin } from '@/lib/server/push';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return json({ error: 'Not allowed' }, 401);
  return json({ enabled: pushOn(), publicKey: publicKey() });
}

// { action: 'subscribe' | 'unsubscribe' | 'test', subscription? }
export async function POST(req) {
  if (!(await isAdmin())) return json({ error: 'Not allowed' }, 401);
  if (!pushOn()) return json({ error: 'Notifications are not set up yet. Add VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in Hostinger.' }, 503);
  const b = await readJson(req, 4000);
  const sub = b?.subscription;
  const valid = sub && typeof sub.endpoint === 'string' && sub.endpoint.startsWith('https://') && sub.endpoint.length < 600 && sub.keys && typeof sub.keys.p256dh === 'string' && typeof sub.keys.auth === 'string';
  if (b?.action === 'subscribe') { if (!valid) return json({ error: 'That phone sent an invalid subscription.' }, 400); await saveSub({ endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }); return json({ ok: true }); }
  if (b?.action === 'unsubscribe') { if (valid || typeof sub?.endpoint === 'string') await removeSub(sub.endpoint); return json({ ok: true }); }
  if (b?.action === 'test') { const r = await notifyAdmin({ title: 'Ahluwalia Farm', body: 'Notifications are working.', tag: 'test' }); return json({ ok: true, sent: r.sent }); }
  return json({ error: 'Unknown action.' }, 400);
}
