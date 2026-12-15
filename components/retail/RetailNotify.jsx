'use client';
import { useEffect, useState } from 'react';
import { useRetail } from './RetailProvider';

const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
const api = (body) => fetch('/api/retail/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) }));

// Turns phone notifications for new orders on or off, and registers the admin app on this device.
export default function RetailNotify() {
  const { user } = useRetail();
  const [state, setState] = useState('checking'); // checking | unsupported | ios | needsetup | off | on | blocked
  const [key, setKey] = useState('');
  const [msg, setMsg] = useState('');
  const setToast = (m) => { setMsg(m); setTimeout(() => setMsg(''), 5000); };

  useEffect(() => { if (!user) return; (async () => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return setState(ios && !standalone ? 'ios' : 'unsupported');
    const r = await fetch('/api/retail/push').then((x) => x.json()).catch(() => ({}));
    if (!r.enabled) return setState('needsetup');
    setKey(r.publicKey);
    if (Notification.permission === 'denied') return setState('blocked');
    const reg = await navigator.serviceWorker.register('/retail-sw.js', { scope: '/retail' }).catch(() => null);
    const sub = reg && (await reg.pushManager.getSubscription());
    setState(sub && Notification.permission === 'granted' ? 'on' : 'off');
  })(); }, [user]);

  async function turnOn() {
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setState('blocked');
      const reg = await navigator.serviceWorker.register('/retail-sw.js', { scope: '/retail' }); await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) }));
      const r = await api({ action: 'subscribe', subscription: sub.toJSON() });
      if (!r.ok) return setToast(r.data.error || 'Could not turn on notifications.');
      setState('on'); setToast('Notifications are on. Sending a test…'); await api({ action: 'test' });
    } catch (e) { setToast('Could not turn on notifications on this phone.'); }
  }
  async function turnOff() {
    const reg = await navigator.serviceWorker.getRegistration('/retail'); const sub = reg && (await reg.pushManager.getSubscription());
    if (sub) { await api({ action: 'unsubscribe', subscription: { endpoint: sub.endpoint } }); await sub.unsubscribe(); }
    setState('off'); setToast('Notifications are off on this phone.');
  }

  if (!user || state === 'checking' || state === 'unsupported') return null;
  const label = { ios: 'Add to Home Screen first', needsetup: 'Notifications not available', blocked: 'Notifications blocked', off: 'Turn on notifications', on: 'Notifications on' }[state];
  const hint = { ios: 'On iPhone: tap Share, then Add to Home Screen, and open the app from there.', needsetup: 'Notifications are not available yet.', blocked: 'Allow notifications for this site in your phone settings.' }[state];
  const click = state === 'off' ? turnOn : state === 'on' ? turnOff : () => setToast(hint);
  return <><button type="button" className="rt-bell" onClick={click} title={label}>{state === 'on' ? 'Alerts on' : state === 'off' ? 'Turn on alerts' : 'Alerts'}</button>{msg && <span className="rt-bellmsg" role="status">{msg}</span>}</>;
}
