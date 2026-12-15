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

async function sendTo(pick, { title, body, url, tag }) {
  if (!pushOn()) return { sent: 0 };
  try {
    init();
    const subs = (await listSubs()).filter(pick);
    const payload = JSON.stringify({ title, body, url, tag });
    let sent = 0;
    await Promise.all(subs.map(async (s) => {
      const sub = { endpoint: s.endpoint, keys: s.keys };
      try { await webpush.sendNotification(sub, payload, { TTL: 3600 }); sent++; }
      catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await removeSub(s.endpoint).catch(() => {}); else console.error('PUSH_FAILED', e.statusCode || e.message); }
    }));
    return { sent };
  } catch (e) { console.error('PUSH_ERROR', e.message); return { sent: 0 }; }
}
// Alert to every phone the admin has allowed (admin phones have no retailer name saved). Never throws.
export const notifyAdmin = ({ title, body, url = '/ansh', tag }) => sendTo((s) => !s.r, { title, body, url, tag });
// Alert to the phones one retailer has allowed. Never throws.
export const notifyRetailer = (username, { title, body, url = '/retail/orders', tag }) => sendTo((s) => s.r && s.r === username, { title, body, url, tag });
