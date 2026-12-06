const CACHE = 'fire-air-v3';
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
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key); // drop older app versions
    await self.clients.claim();
  })());
});

const rejectAfter = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));

async function cachedOrNetwork(request, network) {
  const cache = await caches.open(CACHE);
  return (await cache.match(request, { ignoreSearch: true })) ?? network;
}

// Only the hotspot file must be fresh; waiting for it is capped so weak signal cannot stall the page.
async function networkFirst(request, network) {
  try {
    return await Promise.race([network, rejectAfter(NETWORK_TIMEOUT_MS)]);
  } catch {
    return cachedOrNetwork(request, network);
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const network = fetch(request);
  network.catch(() => {});                       // the cache or the timeout may win
  // Keep a copy for next time; clone before anything else reads the body.
  event.waitUntil(
    network
      .then((res) => (res.ok ? res.clone() : null))
      .then(async (copy) => { if (copy) await (await caches.open(CACHE)).put(request, copy); })
      .catch(() => {}),
  );
  event.respondWith(url.pathname.endsWith('/data/fires.json')
    ? networkFirst(request, network)
    : cachedOrNetwork(request, network));
});
