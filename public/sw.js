// I-F10: offline 404. Navigations only; network first; on a network error, serve the cached
// receiver with status 404 so the semantics survive offline too.
const CACHE = 'kilo404-v2';
const PRECACHE = [
  '/404.html', '/assets/site.css', '/assets/404/404.css', '/assets/sitemap.json',
  '/assets/404/main.js', '/assets/404/matcher.js', '/assets/404/cipher.js', '/assets/404/broadcast.js',
  '/assets/404/dial.js', '/assets/404/audio.js', '/assets/404/panel.js', '/assets/404/log.js',
  '/assets/404/i18n.js', '/assets/404/memory.js', '/assets/404/motion.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(async () => {
      const cached = await caches.match('/404.html');
      const body = cached ? await cached.text() : '<!doctype html><p>Offline. <a href="/">Home</a></p>';
      return new Response(body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
    }));
    return;
  }
  // Receiver assets: network first, cache as fallback (so offline modules still load).
  if (PRECACHE.includes(url.pathname)) {
    e.respondWith(fetch(req).catch(() => caches.match(url.pathname)));
  }
});
