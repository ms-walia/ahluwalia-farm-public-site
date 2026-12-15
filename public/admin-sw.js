// Service worker for the admin app: shows order alerts and opens the admin panel when one is tapped.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Ahluwalia Farm', { body: d.body || '', icon: '/admin-icon-192.png', badge: '/admin-icon-192.png', tag: d.tag || undefined, data: { url: d.url || '/ansh' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/ansh';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((all) => {
    for (const c of all) if (c.url.includes('/ansh') && 'focus' in c) return c.focus();
    return self.clients.openWindow(url);
  }));
});
