// Newest version first when there is a connection, the kept copy when there is not (or when the line is very slow).
const C = 'blood-crown-v1', CORE = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(CORE))); });
// Other games share this address, so only this game's own old copies are cleared.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('blood-crown-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/version.json') || r.cache === 'reload') return; // asking for the newest version must never be answered from the kept copy
  const page = r.mode === 'navigate', key = page ? './' : r;
  e.respondWith((async () => {
    const c = await caches.open(C), kept = await c.match(key);
    const net = fetch(r).then(async x => { if (x.ok) await c.put(key, x.clone()); return x; });
    if (!kept) return net;
    e.waitUntil(net.catch(() => {}));
    return Promise.race([net.then(x => (x.ok ? x : kept)).catch(() => kept), new Promise(ok => setTimeout(() => ok(kept), 6000))]);
  })());
});
