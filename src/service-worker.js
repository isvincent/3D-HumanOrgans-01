const scope = new URL(self.registration.scope);
const homepage = new URL('index.html', scope);
const assets = new Set(BUILD_ASSETS.map((path) => new URL(path, scope).href));
const prefix = 'anatomy-lab:' + scope.href + ':';
const cacheName = prefix + BUILD_VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...assets].map((url) => new Request(url, { cache: 'reload' })));
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith(prefix) && name !== cacheName)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;

  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;
  const isHome = request.mode === 'navigate' &&
    (url.pathname === scope.pathname || url.pathname === homepage.pathname);
  const lookup = isHome ? homepage.href : url.href;
  if (!assets.has(lookup)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(lookup)) ?? fetch(request);
  })());
});
