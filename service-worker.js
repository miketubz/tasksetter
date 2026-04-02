// ── TASK SETTER SERVICE WORKER ──
// By Mike Tubel

const CACHE_NAME = 'tasksetter-v1';
const ASSETS = [
  '/tasksetter/',
  '/tasksetter/index.html',
  '/tasksetter/manifest.json'
];

// ── INSTALL: cache all assets ──
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('TaskSetter: Caching assets...');
        return cache.addAll(ASSETS);
      })
      .then(() => self.skipWaiting())
  );
});

// ── ACTIVATE: clean old caches ──
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => {
            console.log('TaskSetter: Removing old cache:', key);
            return caches.delete(key);
          })
      )
    ).then(() => self.clients.claim())
  );
});

// ── FETCH: serve from cache, fallback to network ──
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(cached => {
        if (cached) {
          // Serve from cache
          return cached;
        }
        // Not in cache — fetch from network
        return fetch(event.request)
          .then(response => {
            // Cache new valid responses
            if (
              response &&
              response.status === 200 &&
              response.type === 'basic'
            ) {
              const responseClone = response.clone();
              caches.open(CACHE_NAME).then(cache => {
                cache.put(event.request, responseClone);
              });
            }
            return response;
          })
          .catch(() => {
            // Offline fallback — serve index.html
            return caches.match('/tasksetter/index.html');
          });
      })
  );
});