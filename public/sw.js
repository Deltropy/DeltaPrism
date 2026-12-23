const CACHE_NAME = 'deltaprism-v2'
const PRECACHE_URLS = ['/favicon.svg', '/apple-touch-icon.png']
const IS_LOCAL_HOST =
  self.location.hostname === 'localhost' ||
  self.location.hostname === '127.0.0.1' ||
  self.location.hostname === '[::1]'

self.addEventListener('install', (event) => {
  if (!IS_LOCAL_HOST) {
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {})),
    )
  }
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => IS_LOCAL_HOST || k !== CACHE_NAME)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => (IS_LOCAL_HOST ? self.registration.unregister() : undefined)),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  if (IS_LOCAL_HOST) return

  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Never intercept API, admin, or Next.js dev HMR traffic
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/console') ||
    url.pathname.startsWith('/_next/webpack-hmr') ||
    url.pathname.startsWith('/_next/static/development/')
  ) {
    return
  }

  // Cache-first only for immutable Next.js production bundles
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            const cacheControl = response.headers.get('cache-control') || ''
            if (response.ok && cacheControl.includes('immutable')) {
              const copy = response.clone()
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
            }
            return response
          }),
      ),
    )
    return
  }

  // Network-first for public pages, falling back to cache when offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('/'))),
    )
  }
})
