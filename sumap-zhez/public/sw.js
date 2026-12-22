// Service worker: приложение открывается без сети. Тайлы карты и чужие сайты не трогает.
const CACHE = 'sumap-v1'
const MAX_ENTRIES = 40
// Сервер может прислать Vary: Origin, а модули запрашиваются иначе, чем при установке
const MATCH = { ignoreVary: true }

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const page = await fetch('/', { cache: 'reload' })
      if (!page.ok) throw new Error(`Start page: ${page.status}`)
      const html = await page.clone().text()
      await cache.put('/', page)
      // Имена файлов сборки меняются, поэтому берём их из самой страницы
      const assets = [...html.matchAll(/(?:src|href)="\.?(\/assets\/[^"]+)"/g)].map((m) => m[1])
      await cache.addAll([...assets, '/manifest.json', '/icon-192.png'])
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith('sumap-') && key !== CACHE) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})

async function put(request, response) {
  const cache = await caches.open(CACHE)
  await cache.put(request, response)
  // Файлы прошлых сборок копятся, самые старые удаляем
  const old = (await cache.keys()).filter((r) => new URL(r.url).pathname.startsWith('/assets/'))
  for (const r of old.slice(0, Math.max(0, old.length - MAX_ENTRIES))) await cache.delete(r)
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  // Страница: сначала сеть, чтобы обновления приходили сразу, без сети из кеша
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && url.pathname === '/') event.waitUntil(put('/', response.clone()))
          return response
        })
        .catch(async () => (await caches.match('/')) ?? Response.error()),
    )
    return
  }

  // Файлы сборки неизменны (в имени хеш), остальное своё отдаём из сети с запасом в кеше
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request, MATCH).then(
        (hit) =>
          hit ??
          fetch(request).then((response) => {
            if (response.ok) event.waitUntil(put(request, response.clone()))
            return response
          }),
      ),
    )
  } else {
    event.respondWith(fetch(request).catch(async () => (await caches.match(request, MATCH)) ?? Response.error()))
  }
})
