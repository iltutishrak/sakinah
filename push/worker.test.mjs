import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PrayerDevice, validate } from './worker.mjs'
import { execFileSync } from 'node:child_process'
const fresh = async () => {
  let saved,
    alarm,
    sent = []
  const db = {
    get: async () => structuredClone(saved),
    put: async (_, v) => {
      saved = structuredClone(v)
    },
    deleteAlarm: async () => {
      alarm = null
    },
    deleteAll: async () => {
      saved = null
    },
    setAlarm: async (at) => {
      alarm = at
    },
  }
  const env = {
    SUBJECT: 'https://example.org',
    VAPID: execFileSync(process.execPath, ['key.mjs'], { encoding: 'utf8' }),
  }
  const d = new PrayerDevice({ storage: db, blockConcurrencyWhile: (f) => f() }, env)
  const client = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ])
  const sub = {
    endpoint: 'https://web.push.apple.com/fake-test-endpoint',
    keys: {
      p256dh: Buffer.from(await crypto.subtle.exportKey('raw', client.publicKey)).toString('base64url'),
      auth: Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64url'),
    },
  }
  const now = Date.now()
  const events = Array.from({ length: 5 }, (_, n) => [now - 50 + n * 3600000, n])
  const change = async (action, queue = events) =>
    d.fetch({ json: async () => ({ sub, events: queue, action }) })
  const mock = (status = 201) => {
    d.send = async (_, payload) => {
      sent.push(payload)
      return status
    }
  }
  return { sub, events, d, change, mock, sent, alarm: () => alarm, entry: () => saved }
}
test('signed encrypted push request, no network', async () => {
  const { d, sub } = await fresh()
  const real = globalThis.fetch
  try {
    globalThis.fetch = async (url, r) => {
      assert.equal(url, sub.endpoint)
      assert.equal(r.redirect, 'manual')
      assert.match(r.headers.authorization, /^vapid t=/)
      assert.equal(r.headers['content-encoding'], 'aes128gcm')
      assert.equal(r.body.byteLength, 4096)
      return new Response('', { status: 201 })
    }
    assert.equal(await d.send(sub, { prayer: 1, at: Date.now() }), 201)
  } finally {
    globalThis.fetch = real
  }
})
test('accept only supported push endpoints and bounded prayer timetables', async () => {
  const { sub, events } = await fresh()
  const valid = () => validate({ action: 'enable', sub, events }, Date.now())
  assert(valid())
  sub.endpoint = 'https://example.org/1234567890'
  assert(!valid())
  sub.endpoint = 'https://web.push.apple.com/1234567890'
  events[2][1] = 5
  assert(!valid())
})
test('test notification, next alarm, no duplicate on repeat, disable', async () => {
  const { d, change, mock, events, alarm, entry, sent } = await fresh()
  mock()
  assert.equal((await change('enable')).status, 200)
  assert.equal(sent[0].test, true)
  assert.equal(alarm(), events[0][0])
  await d.alarm()
  await d.alarm()
  assert.equal(sent.length, 2)
  assert.equal(sent[1].prayer, 0)
  assert.equal(alarm(), events[1][0])
  await change('disable')
  assert.equal(entry(), null)
  assert.equal(alarm(), null)
  assert.equal((await change('sync')).status, 410)
})
test('retry transient errors, discard expired subscriptions', async () => {
  const { d, change, mock, events, alarm, entry } = await fresh()
  mock()
  await change('enable')
  mock(503)
  await d.alarm()
  assert(alarm() > Date.now())
  assert.deepEqual(entry().events, events)
  mock(410)
  await d.alarm()
  assert.equal(entry(), null)
})

test('lock screen test runs on an alarm and preserves the upcoming prayer', async () => {
  const { d, change, mock, alarm, sent, events } = await fresh()
  mock()
  const later = events.slice(1)
  await change('enable', later)
  const before = Date.now()
  assert.equal((await change('test')).status, 200)
  assert(alarm() >= before + 30000 && alarm() <= Date.now() + 30000)
  assert.equal((await change('test')).status, 429)
  const original = Date.now,
    at = alarm()
  try {
    Date.now = () => at + 5
    await d.alarm()
    assert.equal(sent.length, 2)
    assert.equal(sent[1].delayed, true)
    assert.equal(alarm(), later[0][0])
  } finally {
    Date.now = original
  }
})
