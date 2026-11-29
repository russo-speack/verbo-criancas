/* Recebe os avisos (mesmo com o app fechado) e abre o app ao tocar. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Verbo Crianças', { body: d.body || '', icon: 'icon-192.png', badge: 'badge-96.png', vibrate: [120, 60, 120], lang: 'pt-BR', tag: 'verbo-aviso', renotify: true, data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : self.clients.openWindow(url)));
});
self.addEventListener('fetch', () => {});
