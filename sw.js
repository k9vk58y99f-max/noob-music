// NooB MusiC – Offline-Speicher und automatische Updates.
// Bei Internet wird immer die neueste Version geladen, ohne Internet die gespeicherte.
const CACHE = 'noob-music-v2';
const FILES = ['./', 'index.html', 'worker.js', 'lame.min.js', 'manifest.json',
  'apple-touch-icon.png', 'icon-96.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function fresh(req) {
  const c = await caches.open(CACHE);
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (res && res.ok) {
      const old = await c.match(req);
      await c.put(req, res.clone());
      // Hat sich die App geändert? Dann Bescheid geben.
      if (old && req.mode === 'navigate') {
        const [a, b] = await Promise.all([old.text(), res.clone().text()]);
        if (a !== b) (await self.clients.matchAll()).forEach((cl) => cl.postMessage('updated'));
      }
    }
    return res;
  } catch (err) {
    const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await c.match('index.html'));
    if (hit) return hit;
    throw err;
  }
}
async function fonts(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  try { const res = await fetch(req); c.put(req, res.clone()); return res; } catch (e) { return Response.error(); }
}

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.protocol === 'blob:' || u.protocol === 'data:') return;
  if (u.origin === location.origin) e.respondWith(fresh(e.request));
  else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(fonts(e.request));
});
