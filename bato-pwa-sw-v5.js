try{importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');}catch(e){}
// BATO PWA service worker v5 (20261228) — force update. New filename and new
// cache names purge every old BATO shell/assets cache on the phone; HTML,
// manifest and the worker itself are always network no-store; the new worker
// skips waiting, claims clients and tells pages to reload exactly once.
const CACHE = 'bato-pwa-v142-20270102';
const ASSETS = 'bato-assets-v2';
const SHELL = ['./index.html?cream=142', './order.html?cream=142', './manifest-bato.webmanifest?v=141', './icon-192-v8.png', './icon-512-v8.png', './apple-touch-icon-v8.png', './order-light.html?cream=142', './bato-story-01.webp?v=78', './bato-story-02.webp?v=78', './bato-story-03.webp?v=78', './bato-story-04.webp?v=78', './bato-story-05.webp?v=78', './bato-story-06.webp?v=78', './bato-story-07.webp?v=78', './bato-story-08.webp?v=78', './bato-logo-cream-noshadow.webp?v=78', './bato-smart.webp?v=141', './bato-logo-menu.webp?v=141', './bato-opening-pull-v128.webp?v=141'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => Promise.allSettled(SHELL.map(url => fetch(url, {cache: 'no-store'}).then(res => { if (!res.ok) throw new Error(url); return cache.put(url, res); }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('bato-') && k !== CACHE && k !== ASSETS).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
    .then(() => self.clients.matchAll({type: 'window', includeUncontrolled: true}))
    .then(clients => clients.forEach(c => { try { c.postMessage({type: 'BATO_UPDATED_V10', version: CACHE}); } catch (e) {} })));
});
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.headers.get('range') || /\.mp3$/.test(new URL(req.url).pathname)) return; // audio: straight to network
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('.zip')) {
    event.respondWith(caches.open(ASSETS).then(async cache => {
      const retry = url.searchParams.has('r');
      if (!retry) { const hit = await cache.match(req); if (hit) return hit; }
      const res = await fetch(req, {cache: 'no-store'});
      if (res.ok) { const copy = res.clone(); const storeReq = retry ? new Request(url.origin + url.pathname + '?v=' + (url.searchParams.get('v') || '')) : req; cache.keys().then(keys => Promise.all(keys.filter(k => new URL(k.url).pathname === url.pathname && k.url !== req.url).map(k => cache.delete(k)))).then(() => cache.put(storeReq, copy)).catch(() => {}); }
      return res;
    }));
    return;
  }
  const fresh = req.mode === 'navigate' || /\.(html|webmanifest|js)$/.test(url.pathname);
  const versioned = !fresh && (url.searchParams.has('v') || url.searchParams.has('cream'));
  if (versioned) {
    event.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    })));
    return;
  }
  event.respondWith(
    fetch(req, fresh ? {cache: 'no-store'} : {cache: 'no-cache'}).then(res => {
      if (res.ok && !fresh) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(async () => (await caches.match(req, {ignoreSearch: true})) || (req.mode === 'navigate' ? caches.match('./index.html?cream=142') : Response.error()))
  );
});
