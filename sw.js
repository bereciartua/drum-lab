/* The scope can be a subdirectory, including /drum-lab/ on GitHub Pages. */
const prefix = 'drumlab:' + self.registration.scope;
const cacheName = prefix + 'v9';
const shell = [
  './',
  'index.html',
  'css/style.css',
  'css/studio.css',
  'js/composer.js',
  'js/poly.js',
  'js/samples.js',
  'js/transcribe.js',
  'js/clips.js',
  'fonts/inter-latin.woff2',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  ...'model theme audio timing transport midi patterns lessons devices visuals player io catalogue ui guide views practice workspace studio hardware course es sound profiles notation performance rhythm rehearsal learning app'
    .split(' ')
    .map((name) => 'js/' + name + '.js'),
];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(shell)));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const hit = await cache.match(req, { ignoreSearch: true });
      try {
        const response = await fetch(req);
        if (hit && response.ok) await cache.put(new Request(req.url.split('?')[0]), response.clone());
        return response;
      } catch (e) {
        if (hit) return hit;
        throw e;
      }
    })(),
  );
});
