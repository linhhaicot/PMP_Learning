importScripts('sw-manifest.js');
const { version, files } = self.PRECACHE;

const addFresh = (cache, urls) =>
  Promise.all(urls.map((u) => cache.add(new Request(u, { cache: 'reload' }))));

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await addFresh(cache, files);
    const res = await fetch('data/manifest.json', { cache: 'reload' });
    const manifest = await res.json();
    const dataFiles = [...manifest.files, ...(manifest.vocab ? [manifest.vocab] : []), ...(manifest.vocabLinks ? [manifest.vocabLinks] : [])];
    await addFresh(cache, ['data/manifest.json', ...dataFiles.map((f) => 'data/' + f)]);
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== version) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

async function cacheFirst(req) {
  const cached = await caches.match(req, { ignoreSearch: true });
  if (cached) return cached;
  try {
    return await fetch(req);
  } catch (err) {
    if (req.mode === 'navigate') {
      const index = await caches.match('index.html');
      if (index) return index;
    }
    throw err;
  }
}

const NETWORK_TIMEOUT_MS = 3000;

async function networkFirst(req, event) {
  const cache = await caches.open(version);
  let res = null;
  let error = null;
  let timer;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT_MS);
    });
    res = await Promise.race([fetch(req, { cache: 'no-cache' }), timeout]);
  } catch (err) {
    error = err;
  } finally {
    clearTimeout(timer);
  }
  if (res && res.ok) {
    event.waitUntil(cache.put(req, res.clone()).catch(() => {}));
    return res;
  }
  const cached = await cache.match(req);
  if (cached) return cached;
  if (res) return res;
  throw error;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const dataPrefix = new URL('data/', self.registration.scope).pathname;
  event.respondWith(url.pathname.startsWith(dataPrefix) ? networkFirst(req, event) : cacheFirst(req));
});
