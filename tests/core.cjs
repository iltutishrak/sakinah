// Run with node tests/core.cjs. Uses the same unmodified library as the browser.
const assert = require('node:assert/strict')
const S = require('../dist/schedule.js')
const fs = require('node:fs')
global.window = global
for (const f of fs.readdirSync(__dirname + '/../dist/data')) require('../dist/data/' + f)
assert.equal(quran.length, 114)
assert.equal(
  quran.reduce((sum, c) => sum + c.verses.length, 0),
  6236,
)
assert.equal(quran[1].verses.length, 286)
for (const [i, c] of quran.entries()) {
  assert.equal(c.id, i + 1)
  assert.equal(c.total_verses, c.verses.length)
  c.verses.forEach((v, n) => assert(v.id === n + 1 && v.text))
  for (const lang of 'en bn ur id zh tr ru sv fr es transliteration'.split(' ')) {
    const tr = global['tr_' + lang][i]
    assert.equal(tr.length, c.verses.length)
    assert(tr.every((a) => typeof a === 'string' && a.length > 0))
  }
}
assert(cities.length > 70000)
const find = (name) => cities.find((c) => c[0] === name)
const makkah = find('Makkah'),
  dhaka = find('Dhaka'),
  seattle = find('Seattle')
function clock(date, city) {
  return S.fmt(city[4], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date)
}
function compare(city, expected) {
  const r = S.calc('2026-12-25', { city })
  const mins = (s) => +s.slice(0, 2) * 60 + +s.slice(-2)
  const deltas = r.events.map((e, i) => mins(clock(e.date, city)) - mins(expected[i]))
  assert(deltas.every((d) => Math.abs(d) <= 1))
  console.log(city[0], 'minutes versus AlAdhan', deltas)
}
compare(makkah, ['05:34', '06:56', '12:21', '15:25', '17:46', '19:16'])
compare(dhaka, ['05:17', '06:38', '11:58', '15:43', '17:19', '18:39'])
for (const city of [
  seattle,
  dhaka,
  makkah,
  find('Sydney'),
  find('London'),
  find('Kathmandu'),
  find('Jakarta'),
  find('Tromsø'),
  ['Kiritimati', 'KI', 1.87, -157.4, 'Pacific/Kiritimati'],
  ['Apia', 'WS', -13.8, -171.75, 'Pacific/Apia'],
]) {
  for (const day of ['2026-03-08', '2026-06-21', '2026-11-01', '2026-12-21']) {
    const r = S.calc(day, { city })
    assert(r.valid, city[0] + ' ' + day)
    assert.equal(S.day(r.times.dhuhr, city[4]), day)
    assert(S.qibla(city) >= 0 && S.qibla(city) < 360)
  }
}
assert(Math.abs(S.qibla(dhaka) - 277.66) < 0.1)
assert(Math.abs(S.qibla(find('London')) - 119) < 1)
for (const method of Object.keys(S.methods)) assert(S.calc('2027-01-01', { city: dhaka, method }).valid)
const day = '2026-12-25'
const a = S.calc(day, { city: dhaka })
assert(a.times.asr > S.calc(day, { city: dhaka, asr: 'Shafi' }).times.asr)
assert.equal(+S.calc(day, { city: dhaka, adjust: { fajr: 6 } }).times.fajr - +a.times.fajr, 360000)
assert.equal(S.next(a.times.fajr, { city: dhaka }).name, 'dhuhr')
assert.equal(S.next(a.times.isha, { city: dhaka }).key, '2026-12-26')
assert.equal(S.shift('2028-02-28', 1), '2028-02-29')
for (const [d, minutes] of [
  ['2027-02-01', 90],
  ['2027-02-16', 120],
]) {
  const { times } = S.calc(d, { city: makkah })
  assert.equal((times.isha - times.maghrib) / 60000, minutes)
}
console.log(
  'Passed calendar, prayer, location, Qibla and Qur’an integrity checks.',
  cities.length,
  'cities.',
)

// Independent check: project the Kaaba's Earth-centred position on the local east/north plane.
const rad = Math.PI / 180
const xyz = (lat, lon) => [
  Math.cos(rad * lat) * Math.cos(rad * lon),
  Math.cos(rad * lat) * Math.sin(rad * lon),
  Math.sin(rad * lat),
]
const target = xyz(21.4225241, 39.8261818)
const dotTarget = (v) => v.reduce((sum, x, i) => sum + x * target[i], 0)
let largest = 0
for (const c of cities) {
  const east = xyz(0, c[3] + 90),
    north = xyz(c[2] + 90, c[3])
  const expected = Math.atan2(dotTarget(east), dotTarget(north)) / rad
  const err = Math.abs(((S.qibla(c) - expected + 540) % 360) - 180)
  assert(err < 0.001, c[0] + ' direction error ' + err)
  largest = Math.max(largest, err)
}
console.log(cities.length, 'independent Qibla bearings, largest difference in degrees', largest)
for (const c of [seattle, dhaka, find('London'), find('Sydney')])
  console.log(c[0], S.qibla(c).toFixed(2))
