// Only cache this app's own public static files. No user data goes into the cache.
const version = 'sakinah-static-v4'
const paths = [
  './',
  'index.html',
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
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.addAll(paths))
      .then(() => self.skipWaiting()),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith('sakinah-static-') && name !== version) await caches.delete(name)
      await self.clients.claim()
    })(),
  ),
)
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
