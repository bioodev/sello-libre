// El marcador de abajo se reemplaza en cada build (commit + hora; ver swBuildId en astro.config.mjs). Al
// activarse, el SW borra las cachés con otro nombre, así cada despliegue limpia las anteriores.
const CACHE_NAME = 'sello-libre-__BUILD_ID__'
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
]

// Install event - cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Cache assets individually to prevent one failure from breaking everything
      const cachePromises = STATIC_ASSETS.map(async (url) => {
        try {
          const response = await fetch(url)
          if (response.ok) {
            await cache.put(url, response)
          }
        } catch (error) {
          console.warn(`Failed to cache ${url}:`, error)
        }
      })
      await Promise.all(cachePromises)
    })
  )
  self.skipWaiting()
})

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    })
  )
  self.clients.claim()
})

// Rutas con sesión o datos privados: nunca se cachean (tras cerrar sesión no deben quedar
// páginas del panel disponibles desde la caché del navegador)
const PRIVATE_PREFIXES = ['/admin', '/en/admin', '/artist', '/login', '/register-artist', '/api/']

function isPrivate(pathname) {
  return PRIVATE_PREFIXES.some((p) => pathname.startsWith(p))
}

// Fetch event
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Solo GET del mismo origen
  if (request.method !== 'GET' || url.origin !== location.origin) {
    return
  }

  // Privado y API: directo a la red, sin caché ni respuesta de reserva
  if (isPrivate(url.pathname)) {
    return
  }

  // HTML: red primero; la caché solo sirve sin conexión. Incluye las navegaciones normales y las
  // del ClientRouter de Astro, que piden la página con fetch() (no son mode 'navigate'); si no,
  // al volver a una página se serviría una copia vieja hasta recargar.
  const accept = request.headers.get('accept') || ''
  const lastSegment = url.pathname.split('/').pop() || ''
  const isHtml =
    request.mode === 'navigate' ||
    request.destination === 'document' ||
    accept.includes('text/html') ||
    !lastSegment.includes('.')
  if (isHtml) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && response.type === 'basic' && !response.headers.has('set-cookie')) {
            const clone = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone))
          }
          return response
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match('/')))
    )
    return
  }

  // Estáticos (JS/CSS con hash, imágenes, iconos): caché primero y se guardan solo respuestas 200 sin cookies
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached

      return fetch(request).then((response) => {
        if (response.ok && response.type === 'basic' && !response.headers.has('set-cookie')) {
          const clone = response.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone))
        }
        return response
      })
    })
  )
})
