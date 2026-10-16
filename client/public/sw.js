/**
 * LifeLink Progressive Web App (PWA) Service Worker
 * Version: 1.0.0
 * 
 * STRICT SECURITY POLICY:
 * - Caches static app shell assets ONLY (HTML, CSS, JS, icons, offline page)
 * - NEVER caches authenticated API responses (/api/*)
 * - NEVER caches medical records, patient data, QR tokens, or audit logs
 * - Provides offline fallback for navigation requests
 */

const CACHE_NAME = 'lifelink-app-shell-v1';

// Core static assets required for standalone app shell
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/manifest.json',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/icon.svg'
];

// Install Event — Pre-cache static shell assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS);
    }).then(() => {
      // Force active service worker on install
      return self.skipWaiting();
    })
  );
});

// Activate Event — Clean up stale old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[LifeLink SW] Purging outdated cache:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// Fetch Event — Handle network requests with security guarantees
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // 1. STRICT PRIVACY & CORS: Bypass Service Worker completely for all API calls, cross-origin, or non-GET requests
  if (
    url.pathname.includes('/api') ||
    url.origin !== self.location.origin ||
    request.method !== 'GET' ||
    request.headers.has('Authorization')
  ) {
    // Return without event.respondWith: browser handles network request directly
    return;
  }

  // 2. Navigation Requests (User opening pages / routes)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        // If offline and request is navigation, serve cached index.html (SPA routing) or offline fallback
        const cache = await caches.open(CACHE_NAME);
        const cachedIndex = await cache.match('/index.html');
        if (cachedIndex) return cachedIndex;

        const cachedOffline = await cache.match('/offline.html');
        return (
          cachedOffline ||
          new Response('Offline — Please check internet connection', {
            status: 503,
            headers: { 'Content-Type': 'text/plain' },
          })
        );
      })
    );
    return;
  }

  // 3. Static Assets (JS, CSS, fonts, images) — Cache-first with network fallback
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.woff2')
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }

        return fetch(request)
          .then((networkResponse) => {
            // Cache successful static asset responses
            if (
              networkResponse &&
              networkResponse.status === 200 &&
              networkResponse.type === 'basic'
            ) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseToCache);
              });
            }
            return networkResponse;
          })
          .catch(() => {
            // If offline and image requested, return fallback icon
            return caches.match('/favicon.svg');
          });
      })
    );
    return;
  }

  // Default: browser handles other requests natively without SW interception
  return;
});

// Listen for message from client to trigger skipWaiting
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
