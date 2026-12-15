// Phone notifications for the admin app. Needs VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT in the environment.
import * as webpush from 'web-push';
import { listSubs, removeSub } from '@/lib/server/store';

export const pushOn = () => !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
export const publicKey = () => process.env.VAPID_PUBLIC_KEY || '';

let ready = false;
function init() {
  if (ready) return;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@ahluwaliafarm.in', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  ready = true;
}

// Sends one alert to every phone the admin has allowed. Never throws, so a failed alert cannot break an order.
export async function notifyAdmin({ title, body, url = '/ansh', tag }) {
  if (!pushOn()) return { sent: 0 };
  try {
    init();
    const subs = await listSubs();
    const payload = JSON.stringify({ title, body, url, tag });
    let sent = 0;
    await Promise.all(subs.map(async (s) => {
      try { await webpush.sendNotification(s, payload, { TTL: 3600 }); sent++; }
      catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await removeSub(s.endpoint).catch(() => {}); else console.error('PUSH_FAILED', e.statusCode || e.message); }
    }));
    return { sent };
  } catch (e) { console.error('PUSH_ERROR', e.message); return { sent: 0 }; }
}
