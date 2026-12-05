const CACHE = 'fire-air-v1';
const NETWORK_TIMEOUT_MS = 5000;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const res = await fetch('precache.json', { cache: 'no-store' });
    const list = await res.json();
    const cache = await caches.open(CACHE);
    await cache.addAll(list);
    // Best effort: the first visit loads fires.json before this worker controls the page.
    await cache.add('data/fires.json').catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

const rejectAfter = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  const network = fetch(request).then((res) => { if (res.ok) cache.put(request, res.clone()); return res; });
  network.catch(() => {});                       // the timeout may win the race
  try {
    return await Promise.race([network, rejectAfter(NETWORK_TIMEOUT_MS)]);
  } catch {
    return (await cache.match(request, { ignoreSearch: true })) ?? network;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(networkFirst(request));
});
