const CACHE = 'hamed-trading-v2';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    await caches.open(CACHE);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const isNavigation = request.mode === 'navigate';
    try {
      const response = await fetch(request, isNavigation ? { cache: 'no-store' } : { cache: 'no-cache' });
      if (response.ok && !isNavigation && !request.url.endsWith('/sw.js')) {
        const cache = await caches.open(CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    } catch {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (isNavigation) {
        const shell = await caches.match('/');
        if (shell) return shell;
      }
      return new Response('Network unavailable', { status: 503, statusText: 'Offline' });
    }
  })());
});