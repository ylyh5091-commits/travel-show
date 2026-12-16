// Always the newest files when the server answers; the last ones kept here when it does not.
const KEPT = 'family-trip-demo-files';
const FILES = ['./', 'app.webmanifest', 'icon.png', 'small.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(KEPT).then((c) => c.addAll(FILES)));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const kept = await caches.open(KEPT);
    try {
      // ask the server every time (phones otherwise keep a page up to 10 minutes, iPhones longer)
      const answer = await fetch(e.request.mode === 'navigate' ? e.request.url : e.request, { cache: 'no-cache' });
      if (answer.ok) await kept.put(e.request, answer.clone());
      return answer;
    } catch {
      return (await kept.match(e.request, { ignoreSearch: true })) ?? (e.request.mode === 'navigate' ? await kept.match('./') : undefined) ?? Response.error();
    }
  })());
});
// Tapping a suggestion opens the note at the right screen.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const go = e.notification.data?.url || '#/';
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (wins[0]) { await wins[0].focus(); wins[0].postMessage({ go }); return; }
    await self.clients.openWindow(`./${go}`);
  })());
});
