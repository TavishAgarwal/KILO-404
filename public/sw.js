// F10: offline. Navigations only, network first. On a network error: a page we know (cached at
// install from the sitemap, refreshed on every good visit) comes back as itself; anything else gets
// the cached receiver with status 404, so the semantics survive offline too.
const CACHE = 'kilo404-v5';
// The receiver page itself is fetched from an address that can't exist, so we get exactly what a
// lost visitor gets (status 404) on any host. addAll() rejects non-200 responses, so it's cached by hand.
const PAGE_KEY = '/404.html';
const PROBE = '/__kilo404-offline-probe';
// test/page.test.js checks this lists every module in assets/404/.
const PRECACHE = [
  '/assets/site.css', '/assets/404/404.css', '/assets/sitemap.json',
  '/assets/404/main.js', '/assets/404/matcher.js', '/assets/404/cipher.js', '/assets/404/broadcast.js',
  '/assets/404/dial.js', '/assets/404/audio.js', '/assets/404/panel.js', '/assets/404/log.js',
  '/assets/404/i18n.js', '/assets/404/memory.js', '/assets/404/motion.js', '/assets/404/limits.js',
];
const pageKey = (pathname) => pathname.replace(/\/+$/, '') || '/';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })));
    const page = await fetch(PROBE, { cache: 'reload' });
    if (!page.headers.get('content-type')?.includes('text/html')) throw new Error('404 page not cached');
    await c.put(PAGE_KEY, new Response(await page.text(), { headers: { 'content-type': 'text/html; charset=utf-8' } }));
    // The real stations, so a known address still works offline. One failure doesn't stop the install.
    const stations = await (await c.match('/assets/sitemap.json')).json();
    await Promise.all(stations.map(async ({ path }) => {
      try { const r = await fetch(path, { cache: 'reload' }); if (r.ok && !r.redirected) await c.put(pageKey(path), r); } catch { /* next visit */ }
    }));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function navigate(e) {
  const req = e.request;
  const key = pageKey(new URL(req.url).pathname);
  try {
    const res = await fetch(req);
    if (res.ok && !res.redirected) { // keep known pages fresh; clone before the page reads the body
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy)));
    }
    return res;
  } catch {
    const known = key !== PAGE_KEY && (await caches.match(key));
    if (known) return known;
    const cached = await caches.match(PAGE_KEY);
    // Mark the copy so the page can say it's the offline version (navigator.onLine misses a dead server).
    const body = cached ? (await cached.text()).replace('<body class="k404">', '<body class="k404" data-offline="1">') : '<!doctype html><p>Offline. <a href="/">Home</a></p>';
    return new Response(body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') { e.respondWith(navigate(e)); return; }
  // Receiver assets: network first, cache as fallback (so offline modules still load).
  if (PRECACHE.includes(url.pathname)) e.respondWith(fetch(req).catch(() => caches.match(url.pathname)));
});
