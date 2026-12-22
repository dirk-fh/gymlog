// Service Worker: macht die App offline-fähig und installierbar.
const VERSION = 'gymlog-v4';
const SHELL = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/coach.js', 'js/store.js', 'js/exercises.js', 'js/pictograms.js', 'js/config.js', 'manifest.webmanifest', 'assets/icon.svg', 'assets/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Schriften und Supabase-Bibliothek: aus dem Cache, sonst laden und merken.
  if (url.hostname.includes('fonts.') || url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(caches.open(VERSION + '-media').then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }
  // Eigene Dateien: erst Netz (damit Updates sofort ankommen), offline aus dem Cache.
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
  }
});
