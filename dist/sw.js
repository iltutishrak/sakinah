// Only cache this app's own public static files. No user data goes into the cache.
const version = 'sakinah-static-v9'
const paths = [
  './',
  'index.html',
  'qibla.html',
  'mark.svg',
  'icon-192.png',
  'icon-512.png',
  'manifest.webmanifest',
  'style.css',
  'istanbul.jpg',
  'tile.svg',
  'dm.woff2',
  'amiri.woff2',
  'adhan.js',
  'schedule.js',
  'app.js',
  'icons.js',
  'alerts.js',
  'compass.js',
  'tools.js',
  'daily.js',
  'labels.js',
  'countries.js',
  'tz.js',
  'data/quran.js',
  'data/en.js',
  'data/bn.js',
  'data/id.js',
  'data/ur.js',
  'data/fr.js',
  'data/tr.js',
  'data/cities.js',
  'credits.txt',
]
// Only the app shell needs to be atomic. A slow language download must never
// trap installed phones on a previous compass implementation.
const core = paths.filter(
  (path) =>
    (path.endsWith('.js') && !path.startsWith('data/')) ||
    ['./', 'index.html', 'qibla.html', 'style.css'].includes(path),
)
const extras = paths.filter((path) => !core.includes(path))
self.addEventListener('install', (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(version)
      // An older HTTP cache may otherwise refill a brand new app cache with the fixed dial.
      await Promise.all(
        core.map(async (path) => {
          const key = new URL(path, self.registration.scope)
          const source = new URL(key)
          source.searchParams.set('build', version)
          const response = await fetch(source, { cache: 'no-store' })
          if (!response.ok) throw Error('Unable to load ' + path)
          if (
            (path === './' || path === 'index.html') &&
            !(await response.clone().text()).includes('src="compass.js"')
          )
            throw Error('Outdated app shell')
          await cache.put(key, response)
        }),
      )
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('message', (e) => {
  if (e.data === 'compass-ready?') e.source?.postMessage('live-compass-ready')
})
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      await self.clients.claim()
      const cache = await caches.open(version)
      const old = (await caches.keys()).filter(
        (name) => /^sakinah-static-v[0-9]+$/.test(name) && name !== version,
      )
      const keep = new Set(extras)
      for (const name of old) {
        const previous = await caches.open(name)
        for (const request of await previous.keys()) {
          if (!request.url.startsWith(self.registration.scope)) continue
          const path = request.url.slice(self.registration.scope.length)
          if (/^data\/[a-z]+\.js$/.test(path)) keep.add(path)
          if (keep.has(path) && !(await cache.match(path))) {
            const prior = await previous.match(request)
            if (prior) await cache.put(path, prior)
          }
        }
      }
      await Promise.all(old.map((name) => caches.delete(name)))
    })(),
  ),
)
// Download larger offline resources after activation, independently of the compass.
let filling
async function fillOffline() {
  const cache = await caches.open(version)
  await Promise.allSettled(
    extras.map(async (path) => {
      if (!(await cache.match(path))) await cache.add(path)
    }),
  )
}
self.addEventListener('message', (e) => {
  if (e.data === 'fill-offline')
    e.waitUntil(
      (filling ||= fillOffline().finally(() => {
        filling = null
      })),
    )
})
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return
  const relative = url.pathname.slice(new URL(self.registration.scope).pathname.length) || './'
  if (!paths.includes(relative) && !/^data\/[a-z]+\.js$/.test(relative)) return
  e.respondWith(
    (async () => {
      const cache = await caches.open(version)
      const hit = await cache.match(relative)
      if (hit) return hit
      const result = await fetch(e.request)
      if (result.ok) await cache.put(relative, result.clone())
      return result
    })(),
  )
})

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data.json()
  } catch {}
  const name = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'][data?.prayer]
  const test = data?.test || !name
  event.waitUntil(
    self.registration.showNotification(test ? 'Sakinah' : name + ' · Sakinah', {
      body: data?.delayed
        ? 'Your 30-second reminder test worked.'
        : test
          ? 'Your prayer notifications are connected.'
          : 'It’s time for ' + name + '.',
      tag: 'sakinah-' + (data?.at || Date.now()),
      icon: new URL('icon-192.png', self.registration.scope).href,
    }),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window' })
      const app = windows.find((w) => w.url.startsWith(self.registration.scope))
      if (app) return app.focus()
      return self.clients.openWindow(self.registration.scope)
    })(),
  )
})
