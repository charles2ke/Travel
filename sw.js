/* Offline support: the whole site is cached on the first visit. */
importScripts('sw-manifest.js');

const PREFIX = 'travel-site-';
const CACHE = PREFIX + self.PRECACHE_VERSION;
const RUNTIME = 'travel-runtime-v2';
const RUNTIME_HOSTS = ['cdn.plot.ly', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const NETWORK_TIMEOUT_MS = 3000;

/** A redirected response cannot answer a navigation, so store a plain copy. */
async function plainResponse(response) {
  if (!response.redirected) return response;
  return new Response(await response.blob(), { status: response.status, headers: response.headers });
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(self.PRECACHE_FILES.map(async (file) => {
      const response = await fetch(file, { cache: 'reload' });
      if (!response.ok) throw new Error(`Could not cache ${file}: ${response.status}`);
      await cache.put(new URL(file, self.registration.scope).href, await plainResponse(response));
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => (name.startsWith(PREFIX) && name !== CACHE) || name === 'travel-runtime-v1').map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

/** Find a cached file, allowing for "/", extensionless URLs and query strings. */
async function fromCache(request) {
  const cache = await caches.open(CACHE);
  const url = new URL(request.url);
  const base = url.origin + url.pathname;
  const candidates = base.endsWith('/') ? [`${base}index.html`] : [base, `${base}.html`];
  for (const candidate of candidates) {
    const match = await cache.match(candidate);
    if (match) return match;
  }
  return undefined;
}

async function networkFirst(request) {
  const cached = await fromCache(request);
  if (!cached) return fetch(request);
  // The timer covers only the wait for a response, never a download in progress.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NETWORK_TIMEOUT_MS);
  try {
    const response = await fetch(request, { signal: controller.signal });
    return response.status >= 500 ? cached : response;
  } catch {
    return cached;
  } finally {
    clearTimeout(timer);
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(RUNTIME);
  const cached = await cache.match(request);
  if (cached) return cached;
  // Ask with CORS so the status is readable: an opaque failure would be cached for good.
  let response;
  try {
    response = await fetch(request.url, { mode: 'cors', credentials: 'omit' });
  } catch {
    return fetch(request); // A host without CORS still loads, but is not cached.
  }
  if (response.ok) {
    try {
      await cache.put(request, response.clone());
    } catch {
      // Runtime caching is opportunistic; the network response remains usable.
    }
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) event.respondWith(networkFirst(request));
  else if (RUNTIME_HOSTS.includes(url.hostname)) event.respondWith(cacheFirst(request));
});
