// /// <reference lib="webworker" />

// declare const self: ServiceWorkerGlobalScope;

// const CACHE_VERSION = 'kavach-v1-cache-1';

// const APP_SHELL = [
//   '/',
//   '/index.html',
//   '/offline.html',
//   '/manifest.json'
// ];


// // 🔒 NEVER cache these (kept for clarity / future use)
// const NO_CACHE: string[] = [
//   '/api/auth',
//   '/api/admin',
//   '/api/logs',
// ];

// self.addEventListener('install', (event: ExtendableEvent) => {
//   self.skipWaiting();

//   event.waitUntil(
//     caches.open(CACHE_VERSION).then((cache) => {
//       return cache.addAll(APP_SHELL);
//     })
//   );
// });

// self.addEventListener('activate', (event: ExtendableEvent) => {
//   event.waitUntil(
//     caches
//       .keys()
//       .then((keys) =>
//         Promise.all(
//           keys
//             .filter((key) => key !== CACHE_VERSION)
//             .map((key) => caches.delete(key))
//         )
//       )
//       .then(() => self.clients.claim())
//   );
// });

// self.addEventListener('fetch', (event: FetchEvent) => {
//   const { request } = event;

//   // 🔒 Never touch APIs
//   if (
//     request.method !== 'GET' ||
//     request.url.includes('/api/')
//   ) {
//     return;
//   }

//   // 🌐 Navigation (SPA routes)
//   if (request.mode === 'navigate') {
//     event.respondWith(
//       fetch(request)
//         .then(res => res)
//         .catch(() =>
//           caches
//             .match('/index.html')
//             .then(res => res || caches.match('/offline.html'))
//         )
//     );
//     return;
//   }

//   // 📦 Static assets
//   event.respondWith(
//     caches.match(request).then(cached => {
//       if (cached) return cached;

//       return fetch(request)
//         .then(response => {
//           if (!response || response.status !== 200) return response;

//           const clone = response.clone();
//           caches.open(CACHE_VERSION).then(cache => {
//             cache.put(request, clone);
//           });

//           return response;
//         })
//         .catch(() => caches.match('/offline.html'));
//     })
//   );
// });








/// <reference lib="webworker" />

declare const self: ServiceWorkerGlobalScope;

// 🔹 Update this version on every deployment
const CACHE_VERSION = 'kavach-v1-v3';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.json',
];

// Install: cache static assets
self.addEventListener('install', (event: ExtendableEvent) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_VERSION).then(cache => cache.addAll(STATIC_ASSETS))
  );
});

// Activate: delete old caches
self.addEventListener('activate', (event: ExtendableEvent) => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_VERSION)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch: handle requests
self.addEventListener('fetch', (event: FetchEvent) => {
  const { request } = event;

  // 🔒 Never cache API calls
  if (request.url.includes('/api/') || request.method !== 'GET') return;

  // 🌐 Network-first for HTML navigation
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const clone = response.clone();
          caches.open(CACHE_VERSION).then(cache => {
            cache.put('/index.html', clone);
          });
          return response;
        })
        .catch(() =>
          caches.match('/index.html').then(res => res || caches.match('/offline.html'))
        )
    );
    return;
  }

  // 📦 Cache-first for static assets
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      return fetch(request)
        .then(response => {
          if (!response || response.status !== 200) return response;

          const clone = response.clone();
          caches.open(CACHE_VERSION).then(cache => cache.put(request, clone));

          return response;
        })
        .catch(() => caches.match('/offline.html'))
    })
  );
});
