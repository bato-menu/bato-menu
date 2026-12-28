try{importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');}catch(e){}
// BATO PWA service worker v3 — cream fix. Purges every old BATO cache so a
// stale dark shell can never be served again; HTML/manifest always network
// no-store (GitHub Pages sends max-age=600, which kept the old dark page).
const CACHE = 'bato-pwa-v3-cream';
const SHELL = ['./index.html', './manifest-cream.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => Promise.allSettled(SHELL.map(url => cache.add(url))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('bato-') && k !== CACHE && k !== 'bato-assets-v1').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('.zip')) {
    event.respondWith(caches.open('bato-assets-v1').then(async cache => {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req, {cache: 'force-cache'});
      if (res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    }));
    return;
  }
  const fresh = req.mode === 'navigate' || /\.(html|webmanifest)$/.test(url.pathname);
  event.respondWith(
    fetch(req, fresh ? {cache: 'no-store'} : undefined).then(res => {
      if (res.ok && !fresh) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(async () => (await caches.match(req)) || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))
  );
});
