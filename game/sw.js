// The host also serves other apps. Own only this scope and these exact URLs.
const prefix = 'pot:' + self.registration.scope + ':';
const version = prefix + '1.0.0-1';
const files = [
  './',
  './index.html',
  './art.js',
  './game.js',
  './words.js',
  './rules.js',
  './style.css',
  './manifest.webmanifest',
  './icons/pot.svg',
  './icons/192.png',
  './icons/512.png',
  './icons/maskable.png',
  './privacy.html',
  './support.html',
];
self.addEventListener('install', (event) =>
  event.waitUntil(caches.open(version).then((c) => c.addAll(files))),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== version) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope))
    return;
  event.respondWith(
    caches
      .open(version)
      .then(
        async (c) => (await c.match(event.request, { ignoreSearch: true })) || fetch(event.request),
      ),
  );
});
