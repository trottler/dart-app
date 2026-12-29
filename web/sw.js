// Network first, so updates arrive when online; the saved copy is used offline.
// Raise the number in CACHE for every update: that is what makes open copies of the app reload.
const CACHE = 'dart-scoring-20';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'engine.js', 'board.js', 'store.js', 'lang.js', 'voice.js', 'voice-de-f.bin', 'voice-en-f.bin', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
// The host lets browsers reuse files for a while without asking, which would mix or delay versions.
// So the app's own files are always checked with the server. The recordings (.bin) are large, so they are only loaded again if they changed.
// The male voices are not in the list: they are kept once somebody chooses them.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: f.endsWith('.bin') ? 'no-cache' : 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const old = (await caches.keys()).filter((k) => k.startsWith('dart-scoring-') && k !== CACHE);
  await Promise.all(old.map((k) => caches.delete(k)));
  await self.clients.claim();
  if (!old.length) return; // first visit: the page is already current
  // Pages still showing the previous version reload in place. Every dart is already saved.
  // The changed address forces a real reload; app.js removes it again.
  for (const page of await self.clients.matchAll({ type: 'window' })) {
    const url = new URL(page.url);
    url.searchParams.set('v', CACHE.split('-').pop());
    page.navigate(url.href).catch(() => {});
  }
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const own = new URL(e.request.url).origin === self.location.origin;
  e.respondWith((own ? fetch(e.request, { cache: 'no-cache' }) : fetch(e.request)).then((r) => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
