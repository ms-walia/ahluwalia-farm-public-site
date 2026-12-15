'use client';
import { useEffect, useState } from 'react';

const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
const api = (body) => fetch('/api/admin/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) }));

// Turns phone notifications for new orders on or off, and registers the admin app on this device.
export default function NotifyButton({ setToast }) {
  const [state, setState] = useState('checking'); // checking | unsupported | ios | needsetup | off | on | blocked
  const [key, setKey] = useState('');

  useEffect(() => { (async () => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return setState(ios && !standalone ? 'ios' : 'unsupported');
    const r = await fetch('/api/admin/push').then((x) => x.json()).catch(() => ({}));
    if (!r.enabled) return setState('needsetup');
    setKey(r.publicKey);
    if (Notification.permission === 'denied') return setState('blocked');
    const reg = await navigator.serviceWorker.register('/admin-sw.js', { scope: '/ansh' }).catch(() => null);
    const sub = reg && (await reg.pushManager.getSubscription());
    setState(sub && Notification.permission === 'granted' ? 'on' : 'off');
  })(); }, []);

  async function turnOn() {
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setState('blocked');
      const reg = await navigator.serviceWorker.register('/admin-sw.js', { scope: '/ansh' }); await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) }));
      const r = await api({ action: 'subscribe', subscription: sub.toJSON() });
      if (!r.ok) return setToast(r.data.error || 'Could not turn on notifications.');
      setState('on'); setToast('Notifications are on. Sending a test…'); await api({ action: 'test' });
    } catch (e) { setToast('Could not turn on notifications on this phone.'); }
  }
  async function turnOff() {
    const reg = await navigator.serviceWorker.getRegistration('/ansh'); const sub = reg && (await reg.pushManager.getSubscription());
    if (sub) { await api({ action: 'unsubscribe', subscription: { endpoint: sub.endpoint } }); await sub.unsubscribe(); }
    setState('off'); setToast('Notifications are off on this phone.');
  }

  if (state === 'checking' || state === 'unsupported') return null;
  const label = { ios: 'Add to Home Screen first', needsetup: 'Notifications: setup needed', blocked: 'Notifications blocked', off: 'Turn on notifications', on: 'Notifications on' }[state];
  const hint = { ios: 'On iPhone: tap Share, then Add to Home Screen, and open the app from there.', needsetup: 'Add the VAPID keys in Hostinger, then redeploy.', blocked: 'Allow notifications for this site in your phone settings.' }[state];
  return <button type="button" className={'ad-icon ad-notify' + (state === 'on' ? ' is-on' : '')} onClick={state === 'off' ? turnOn : state === 'on' ? turnOff : () => setToast(hint)} aria-label={label} title={label}><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9a6 6 0 0112 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 004 0" />{state === 'on' && <path d="M17 3l2 2M21 7l-2-2" />}</svg></button>;
}
