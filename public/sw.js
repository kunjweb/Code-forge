const CACHE_NAME = 'codeforge-v2-offline';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/sw.js',
  '/src/main.tsx',
  '/src/App.tsx',
  '/src/index.css'
];

// Install event - cache all core assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Caching core assets for offline access');
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch event - Cache-first strategy for assets, Network-first for API
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Check for Save-Data header (if supported by browser)
  const isSaveData = event.request.headers.get('save-data') === 'on';

  // For API calls or external resources, try network first unless in Save-Data mode
  if (url.origin !== self.location.origin) {
    if (isSaveData) {
      // In Save-Data mode, try cache first for external resources too
      event.respondWith(
        caches.match(event.request).then((response) => {
          return response || fetch(event.request).catch(() => {
            // Return a fallback or just fail
            return new Response('Offline and no cache available', { status: 503 });
          });
        })
      );
    } else {
      event.respondWith(
        fetch(event.request).catch(() => {
          return caches.match(event.request);
        })
      );
    }
    return;
  }

  // For local assets, always try cache first (Cache-First Strategy)
  event.respondWith(
    caches.match(event.request).then((response) => {
      // If found in cache, return it immediately
      if (response) return response;

      // Otherwise, fetch from network and cache it for next time
      return fetch(event.request).then((fetchResponse) => {
        // Don't cache if it's not a successful response
        if (!fetchResponse || fetchResponse.status !== 200 || fetchResponse.type !== 'basic') {
          return fetchResponse;
        }

        const responseToCache = fetchResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return fetchResponse;
      });
    })
  );
});
