import { buildPushPayload } from '@block65/webcrypto-web-push'

const providers = new Set([
  'web.push.apple.com',
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
])
const b64 = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
const json = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const failure = (status) => json({ ok: false }, status)
const minute = 60000

// One durable object per endpoint. The push subscription itself is the device credential.
export function validate(body, now) {
  if (!body || !['enable', 'sync', 'test', 'disable'].includes(body.action)) return false
  const { endpoint, keys } = body.sub || {}
  if (
    typeof endpoint !== 'string' ||
    endpoint.length > 2048 ||
    !/^B[A-Za-z0-9_-]{86}$/.test(keys?.p256dh || '') ||
    !/^[A-Za-z0-9_-]{22}$/.test(keys?.auth || '')
  )
    return false
  let u
  try {
    u = new URL(endpoint)
  } catch {
    return false
  }
  if (
    u.protocol !== 'https:' ||
    u.port ||
    u.username ||
    u.password ||
    u.hash ||
    !providers.has(u.hostname) ||
    u.pathname.length < 10
  )
    return false
  if (['disable', 'test'].includes(body.action)) return true
  const a = body.events
  if (!Array.isArray(a) || !a.length || a.length > 1850) return false
  return a.every(
    (v, i) =>
      Array.isArray(v) &&
      v.length === 2 &&
      Number.isSafeInteger(v[0]) &&
      v[0] >= now - minute &&
      v[0] <= now + 370 * 86400000 &&
      Number.isInteger(v[1]) &&
      v[1] >= 0 &&
      v[1] < 5 &&
      (!i || v[0] > a[i - 1][0]) &&
      (i < 6 || v[0] - a[i - 6][0] > 18 * 3600000),
  )
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin')
    if (!env.ORIGINS.split(',').includes(origin)) return failure(403)
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
      'Cache-Control': 'no-store',
    }
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    try {
      const path = new URL(req.url).pathname
      let response
      if (path === '/key' && req.method === 'GET') {
        response = json({ key: JSON.parse(env.VAPID).publicKey })
      } else if (
        path === '/device' &&
        req.method === 'POST' &&
        req.headers.get('Content-Type') === 'application/json'
      ) {
        const limiter = await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || 'unknown' })
        if (!limiter.success) return new Response('{}', { status: 429, headers })
        // HTTP/2 clients can omit Content-Length. Bound the actual incoming bytes.
        const bytes = new Uint8Array(48000)
        let size = 0
        if (!req.body) return failure(400)
        for await (const chunk of req.body) {
          if (size + chunk.length > bytes.length) return failure(413)
          bytes.set(chunk, size)
          size += chunk.length
        }
        const body = JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)))
        if (!validate(body, Date.now())) return failure(400)
        const id = b64(
          await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body.sub.endpoint)),
        )
        const instance = env.DEVICES.get(env.DEVICES.idFromName(id))
        response = await instance.fetch('https://internal/device', {
          method: 'POST',
          body: JSON.stringify(body),
        })
      } else return failure(404)
      return new Response(response.body, {
        status: response.status,
        headers: { ...headers, 'Content-Type': 'application/json' },
      })
    } catch {
      return new Response(JSON.stringify({ok:false,reason:'storage-unavailable'}), { status: 503, headers })
    }
  },
}

export class PrayerDevice {
  constructor(state, env) {
    this.state = state
    this.db = state.storage
    this.env = env
  }
  async send(sub, data) {
    const message = await buildPushPayload(
      { data, options: { ttl: 300, urgency: 'high', topic: 'prayer-' + data.at } },
      sub,
      { ...JSON.parse(this.env.VAPID), subject: this.env.SUBJECT },
    )
    const res = await fetch(sub.endpoint, {
      ...message,
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    })
    return res.status
  }
  async clear() {
    await this.db.deleteAlarm()
    await this.db.deleteAll()
  }
  async fetch(request) {
    const { action, sub, events } = await request.json()
    return this.state.blockConcurrencyWhile(async () => {
      const last = await this.db.get('schedule')
      if (last && (last.sub.keys.auth !== sub.keys.auth || last.sub.keys.p256dh !== sub.keys.p256dh))
        return failure(403)
      if (action === 'disable') {
        await this.clear()
        return json({ ok: true })
      }
      if (!last && action !== 'enable') return failure(410)
      const now = Date.now()
      if (last && now - last.modified < 10000 && action === 'enable') return failure(429)
      if (action === 'test' && last.events.some(([, index]) => index === -1)) return failure(429)
      if (action === 'enable') {
        let code
        try {
          code = await this.send(sub, { test: true, at: now })
        } catch {
          return json({ok:false,reason:'push-unavailable'},503)
        }
        if (code === 404 || code === 410) {
          await this.clear()
          return failure(410)
        }
        if (code < 200 || code >= 300) return failure(502)
      }
      const queue = action === 'test' ? last.events : events
      // Use the exact same alarm and delivery path as a prayer, including when the app is closed.
      if (action === 'test') queue.push([now + 30000, -1])
      if (action === 'sync') queue.push(...last.events.filter(([, index]) => index === -1))
      queue.sort((a, b) => a[0] - b[0])
      await this.db.put('schedule', { sub, events: queue, modified: now })
      await this.db.setAlarm(queue[0][0])
      return json({ ok: true, next: queue[0][0] })
    })
  }
  async alarm() {
    return this.state.blockConcurrencyWhile(async () => {
      const entry = await this.db.get('schedule')
      if (!entry) return
      const now = Date.now(),
        queue = entry.events
      while (queue.length && queue[0][0] <= now) {
        const [at, prayer] = queue[0]
        if (now - at < 5 * minute) {
          let status
          try {
            status = await this.send(
              entry.sub,
              prayer === -1 ? { at, test: true, delayed: true } : { at, prayer },
            )
          } catch {
            status = 503
          }
          if ([410, 404].includes(status)) return this.clear()
          if (status === 429 || status >= 500) {
            await this.db.put('schedule', entry)
            return this.db.setAlarm(now + minute)
          }
        }
        queue.shift()
      }
      if (!queue.length) return this.clear()
      await this.db.put('schedule', entry)
      await this.db.setAlarm(queue[0][0])
    })
  }
}
