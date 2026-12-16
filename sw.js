/* Offline copy of the page: serve the saved copy at once, refresh it in the background.
   Only this app's own files and caches are touched (other pages share this GitHub Pages origin). */
const C = 'gymlog-v8';
const BASE = new URL('./', self.location).href;
const FILES = ['', 'index.html', 'content.js', 'app.js', 'style.css', 'manifest.json', 'icon.png'].map((f) => BASE + f);
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(C).then((c) => c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.indexOf('gymlog-') === 0 && k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), key = u.origin + u.pathname;
  if (FILES.indexOf(key) < 0) return;
  const fresh = caches.open(C).then((c) => fetch(key, { cache: 'no-cache' }).then((r) => (r && r.ok ? c.put(key, r.clone()).then(() => r) : r)));
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(C).then((c) => c.match(key)).then((hit) => hit || fresh));
});
