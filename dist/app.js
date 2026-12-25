'use strict'
const $ = (q) => document.querySelector(q),
  S = Schedule,
  storage = 'sakinah.v1'
let st = {
  city: ['Makkah', 'SA', 21.42664, 39.82563, 'Asia/Riyadh'],
  lang: locales[navigator.language.split('-')[0]] ? navigator.language.split('-')[0] : 'en',
  method: 'auto',
  asr: 'auto',
  format: '12',
  offset: 0,
  adjust: {},
  log: {},
  bells: [],
  marks: [],
  counts: {},
  phrase: 0,
  target: 33,
}
try {
  Object.assign(st, JSON.parse(localStorage.getItem(storage)) || {})
} catch {}
let t = dictionary(st.lang),
  page = 'today',
  dateKey,
  activeDay,
  upcoming,
  timer,
  toastTimer,
  currentSurah = 0
const modal = $('#modal'),
  main = $('#page'),
  zone = () => st.city[4],
  today = () => S.day(new Date(), zone())
const save = () => {
  try {
    localStorage.setItem(storage, JSON.stringify(st))
  } catch {
    toast('Storage unavailable. Changes last for this visit only.')
  }
}
function toast(message) {
  ;(modal.open ? modal : document.body).append($('#toast'))
  clearTimeout(toastTimer)
  $('#toast').textContent = message
  $('#toast').hidden = false
  toastTimer = setTimeout(() => ($('#toast').hidden = true), 3800)
}
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m],
  )
const icon = (name, size = 20) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name] || ''}</svg>`
const btn = (action, body, cls = '', label = '') =>
  `<button type="button" data-act="${action}" class="${cls}" ${label ? 'aria-label="' + esc(label) + '" title="' + esc(label) + '"' : ''}>${body}</button>`
const ib = (action, img, label, cls = '') => btn(action, icon(img), 'round ' + cls, label)
const options = (obj, current) =>
  Object.entries(obj)
    .map(
      ([k, v]) =>
        `<option value="${esc(k)}" ${String(current) === k ? 'selected' : ''}>${esc(v)}</option>`,
    )
    .join('')
const field = (id, title, choices, val) =>
  `<label>${title}<select id="${id}">${options(choices, val)}</select></label>`
const days = (k, opts = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) =>
  S.fmt('UTC', opts, st.lang).format(S.utc(k))
const hijri = (k) => S.hijri(k, st.offset, st.lang === 'en' ? 'en-GB' : st.lang)
const time = (d) =>
  isFinite(+d)
    ? S.fmt(
        zone(),
        {
          hour: st.format === '12' ? 'numeric' : '2-digit',
          minute: '2-digit',
          hourCycle: st.format === '12' ? 'h12' : 'h23',
        },
        st.lang,
      ).format(d)
    : '—'
const styled = (d) => esc(time(d)).replace(/\s(AM|PM|am|pm|ص|م)$/, ' <small>$1</small>')
const place = () => esc(st.city[0]) + (st.city[1] ? ', ' + esc(countries[st.city[1]] || st.city[1]) : '')
const sourceLink = location.protocol === 'file:' ? '../README.md' : 'sakinah.zip'
const placeBtn = () => btn('location', icon('map-pin', 18) + place() + icon('chevron-down', 15), 'chip')
function dialog(title, body) {
  modal.classList.remove('wide')
  document.body.append($('#toast'))
  modal.innerHTML = `<div class="row dialogtitle"><h2 id="modalTitle">${title}</h2>${ib('close', 'x', t.close)}</div><div class="content">${body}</div>`
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
modal.addEventListener('close', () => {
  if ($('#toast')) document.body.append($('#toast'))
})
modal.addEventListener('click', (e) => {
  if (e.target === modal) {
    const b = modal.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      modal.close()
  }
})
const loading = {}
function data(name) {
  const key = ['cities', 'quran'].includes(name) ? name : 'tr_' + name
  if (window[key]) return Promise.resolve(window[key])
  if (!loading[key])
    loading[key] = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'data/' + name + '.js'
      script.onload = () => resolve(window[key])
      script.onerror = () => {
        delete loading[key]
        reject(new Error('Data unavailable'))
      }
      document.head.append(script)
    })
  return loading[key]
}
const toolsList = {
  duas: 'hand-heart',
  calendar: 'calendar-days',
  fasting: 'moon-star',
  hajj: 'map',
  mosques: 'map-pin',
  zakat: 'hand-coins',
  fundamentals: 'sparkles',
  tracker: 'list-checks',
  plan: 'book-marked',
  guide: 'book-open-text',
  reminders: 'bell',
  tahajjud: 'moon',
}
function tiles(all = false) {
  return (
    '<div class="tiles">' +
    Object.entries(toolsList)
      .slice(0, all ? 12 : 6)
      .map(([k, v], i) =>
        btn(
          k,
          `<span class="tone c${i % 6}">${icon(v, 24)}</span>${{ hajj: 'Hajj & Umrah', plan: 'Qur’an plan', fundamentals: 'Five pillars', fasting: st.lang === 'en' ? 'Ramadan' : t.fasting }[k] || t[k]}`,
        ),
      )
      .join('') +
    '</div>'
  )
}
function header() {
  document.documentElement.lang = st.lang
  document.documentElement.dir = ['ar', 'ur'].includes(st.lang) ? 'rtl' : 'ltr'
  $('header').innerHTML = `<div class="wrap bar">
 ${btn('today', '<img src="mark.svg" width="43" height="43" alt="">Sakinah', 'brand')}
 <nav>${[
   ['today', 'house'],
   ['quran', 'book-open'],
   ['qibla', 'compass'],
   ['tasbih', 'circle-dot'],
   ['more', 'layout-grid'],
 ]
   .map(([k, v]) => btn(k, icon(v, 19) + t[k], k === page ? 'chosen' : ''))
   .join('')}</nav>
 <div class="flex controls">${btn('location', icon('map-pin', 18) + '<span>' + esc(st.city[0]) + '</span>' + icon('chevron-down', 15), 'loc', t.change + ' · ' + place())}<i></i>${ib('language', 'globe', t.language)}${ib('settings', 'settings', t.settings)}</div></div>`
  $('footer').innerHTML =
    `<div class="wrap row">${btn('install', icon('download', 16) + 'Add to home screen', 'txt')}<div class="flex">${btn('about', 'Sources & privacy')}<a href="${sourceLink}" download>${icon('code-xml', 18)} Source code</a></div></div>`
}
function go(to) {
  releaseCompass()
  refreshAlerts()
  modal.close()
  clearInterval(timer)
  page = to
  currentSurah = 0
  clearTimeout(progressTimer)
  delete main.dataset.paper
  header()
  if (to === 'today') home()
  if (to === 'quran') reader()
  if (to === 'qibla') qiblaPage()
  if (to === 'tasbih') tasbih()
  if (to === 'more')
    main.innerHTML = `<section class="narrow"><h1>${t.more}</h1><div class="panel">${tiles(true)}</div><div class="extras">${btn('myMosque', icon('map-pin') + word(0), 'chip')}${btn('install', icon('download') + 'Add to home screen', 'chip')}</div><div class="row pads">${placeBtn()}${ib('settings', 'settings', t.settings)}</div></section>`
  window.scrollTo(0, 0)
}
function home() {
  releaseCompass()
  activeDay = today()
  logDay = null
  dateKey = activeDay
  upcoming = S.next(new Date(), st)
  const ok = S.calc(activeDay, st).valid
  main.innerHTML = `<div class="dayStart"><section class="hero"><div class="heroInk">
 <div class="eyebrow"><span></span>${t.next}${!st.chosen ? ' · Makkah' : ''}${upcoming && upcoming.key > activeDay ? ' · ' + t.tomorrow : ''}</div>
 ${
   ok && upcoming
     ? `<div class="lead"><h1>${t[upcoming.name]}</h1><i></i><div class="bigtime">${styled(upcoming.date)}</div></div>
 <div class="flex"><div class="countdown">${icon('clock-3', 19)} <span id="clock" dir="auto"></span></div>${ib('reminders', (st.direct || st.foreground || st.bells.includes(upcoming.name)) ? 'bell-ring' : 'bell', t.reminders, 'glass')}</div>`
     : `<h2>Check your calculation settings</h2>${btn('settings', t.settings, 'chip')}`
 }
 </div></section>
 <section id="homeQibla"></section></div>
 ${season(activeDay)}<section id="schedule"></section>
 <div class="panels"><section class="panel verse" id="daily"></section>
 <section class="panel shortcuts"><h2>${t.quick}</h2>${tiles()}</section></div>
 <section class="panel tracker" id="tracker"></section>`
  qiblaPage(true)
  schedule()
  daily()
  tracking()
  tick()
  timer = setInterval(tick, 1000)
}
function tick() {
  if (activeDay !== today() || (upcoming && upcoming.date <= new Date())) {
    clearInterval(timer)
    home()
    return
  }
  if (!$('#clock')) return
  let n = Math.ceil((upcoming.date - Date.now()) / 1000)
  const h = Math.floor(n / 3600),
    m = Math.floor(n / 60) % 60,
    s = n % 60
  $('#clock').textContent =
    st.lang === 'en'
      ? `${h ? h + 'h ' : ''}${m}m ${String(s).padStart(2, '0')}s remaining`
      : `${t.in} ${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
function sky(key) {
  const sun =
    '<circle cx="24" cy="24" r="10" fill="currentColor" fill-opacity=".24"/>' +
    Array.from({ length: 8 }, (_, i) => `<path d="M24 5v4" transform="rotate(${i * 45} 24 24)"/>`).join(
      '',
    )
  const crescent =
    '<path fill="currentColor" fill-opacity=".24" d="M29 6a17 17 0 1 0 12 24A16 16 0 0 1 29 6Z"/><path d="M11 7v8m-4-4h8M37 9v6m-3-3h6" stroke-width="1.8"/>'
  const horizon =
    '<path d="M5 34h38m-32 6h26M12 28a12 12 0 0 1 24 0ZM4 27h3m34 0h3M10 13l3 3m22 0 3-3" fill="currentColor" fill-opacity=".26"/>'
  return `<svg class="sky ${key}" aria-hidden="true" width="46" height="46" viewBox="0 0 48 48" stroke="currentColor" fill="none" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round">${{ fajr: '<path d="M25 5A14 14 0 1 0 36 26 14 14 0 0 1 25 5Z" fill="currentColor" fill-opacity=".25"/><path d="M6 36h36m-30 6h24M36 7v9m-4.5-4.5h9"/>', sunrise: horizon + '<path d="M24 11V2m-4 4 4-4 4 4"/>', dhuhr: sun, asr: '<g transform="translate(10 -1) scale(.84)">' + sun + '</g><path d="M11 41a7 7 0 0 1 0-14 10 10 0 0 1 19 2 6 6 0 0 1 0 12Z" fill="var(--card)"/>', maghrib: horizon + '<path d="M24 2v9m-4-4 4 4 4-4"/>', isha: crescent }[key]}</svg>`
}
function schedule() {
  const r = S.calc(dateKey, st),
    now = dateKey === activeDay
  $('#schedule').innerHTML =
    `<div class="row heading"><div class="flex titleTime"><h2>${t.times}</h2>${btn('month', icon('calendar', 15) + word(1), 'mini')}</div>
 <div class="datebar">${!now ? btn('return', t.today, 'txt') : ''}${ib('prev', 'chevron-left', 'Previous day')}
 ${btn('calendar', icon('calendar-days', 18) + '<span>' + days(dateKey, { weekday: 'short', month: 'short', year: 'numeric', day: 'numeric' }) + '</span><span class="divider">·</span><span>' + hijri(dateKey) + '</span>', 'date')}
 ${ib('next', 'chevron-right', 'Next day')}</div></div>
 ${
   r.valid
     ? `<div class="times">${r.events
         .map(({ name, date }) => {
           const next = upcoming?.name === name && upcoming.key === dateKey
           return btn(
             'prayer:' + name,
             sky(name) +
               `<span>${t[name]}</span><strong>${styled(date)}</strong>${S.day(date, zone()) !== dateKey ? '<small>' + days(S.day(date, zone()), { month: 'short', day: 'numeric' }) + '</small>' : ''}${jam(dateKey, name)}${next ? '<b></b>' : ''}${st.bells.includes(name) ? icon('bell-ring', 15) : ''}`,
             'prayer ' + (next ? 'active' : ''),
             t[name] + ' ' + time(date) + ' ' + jam(dateKey, name).replace(/<[^>]*>/g, ''),
           )
         })
         .join('')}</div>`
     : '<p>These times are unavailable or overlap. Check your adjustments and local timetable.</p>'
 }
 <div class="row subline">${btn('settings', icon('sliders-horizontal', 15) + ({ Karachi: 'Karachi', MuslimWorldLeague: 'MWL', MoonsightingCommittee: 'Moonsighting', Egyptian: 'Egyptian', NorthAmerica: 'ISNA' }[r.method] || S.methods[r.method].split(' · ')[0]), 'txt')}${btn('myMosque', icon('clock-3', 15) + (activeMosque(dateKey) ? esc(mosque().name) : word(0)), 'txt')}${btn('location', icon('map-pin', 15) + (st.chosen ? esc(st.city[0]) : t.change), 'txt')}</div>
 ${r.high ? '<p class="note">High latitude · Twilight or polar times may be estimates. Check the local timetable.</p>' : ''}`
}
const picks = [
  '94:5',
  '20:114',
  '2:152',
  '93:5',
  '94:6',
  '53:39',
  '112:1',
  '55:13',
  '95:4',
  '87:14',
  '96:1',
  '94:8',
  '108:1',
  '93:3',
  '55:60',
  '103:2',
  '87:15',
  '97:3',
  '94:7',
  '112:2',
]
const readingLang = () => st.trans || st.lang
async function verseData() {
  const lang = readingLang()
  const [q, tr] = await Promise.all([data('quran'), lang === 'ar' ? null : data(lang).catch(() => null)])
  if (!tr && lang !== 'ar') toast('Translation unavailable. Showing Arabic until you reconnect.')
  return { q, tr, lang }
}
const marked = (ref) => st.marks.includes(ref)
const markBtn = (ref) =>
  ib(
    'mark:' + ref,
    marked(ref) ? 'bookmark-check' : 'bookmark',
    marked(ref) ? 'Remove bookmark' : 'Bookmark',
    marked(ref) ? 'saved' : '',
  )
async function daily() {
  const box = $('#daily')
  const ref = picks[Math.floor(+S.utc(activeDay) / 86400000) % picks.length]
  const [c, v] = ref.split(':').map(Number)
  try {
    const { q, tr, lang } = await verseData()
    box.innerHTML = `<div class="row"><h2>${icon('book-open', 22)}${t.verse}</h2>${markBtn(ref)}</div><div class="ar" lang="ar" dir="rtl">${q[c - 1].verses[v - 1].text}</div>
 ${tr ? `<p dir="auto" lang="${lang}">${esc(tr[c - 1][v - 1])}</p>` : ''}
 ${btn('read:' + ref, q[c - 1].transliteration + ' · ' + ref, 'txt')}`
  } catch {
    box.innerHTML = btn('retry', 'Load daily verse', 'chip')
  }
}
let logDay
function tracking() {
  const key = logDay || activeDay,
    list = st.log[key] || [],
    paused = dayPaused(key)
  $('#tracker').innerHTML =
    `<div class="row"><h2>${t.log}</h2><span>${paused ? '—' : list.length + ' / 5'}</span></div><div class="week">${Array.from(
      { length: 7 },
      (_, i) => {
        const k = S.shift(activeDay, i - 6)
        return btn(
          'logday:' + k,
          days(k, { weekday: 'short' }) + trackerDay(k),
          k === key ? 'isday' : '',
          fullDate(k),
        )
      },
    ).join(
      '',
    )}</div>${paused ? '<div class="note">Tracking paused for ' + fullDate(key) + '. No reason is stored. Existing entries are kept. Calendar alerts are unchanged.</div>' : '<div class="checks">' + S.prayers.map((k) => btn('log:' + k, icon(list.includes(k) ? 'circle-check' : 'circle') + t[k], list.includes(k) ? 'checked' : '')).join('') + '</div>'}<div class="pauseLine">${pauseControl(key)}</div>`
}
function toggle(arr, key) {
  return arr.includes(key) ? arr.filter((x) => x !== key) : [...arr, key]
}
function track(k) {
  if (activeDay !== today()) return go('today')
  const key = logDay || activeDay
  st.log[key] = toggle(st.log[key] || [], k)
  save()
  tracking()
}
function prayer(k) {
  const r = S.calc(dateKey, st),
    d = r.times[k]
  dialog(
    t[k],
    `<div class="center">${sky(k)}<h1>${styled(d)}</h1>${days(S.day(d, zone()))}<p>${place()}</p></div>
 ${activeMosque(dateKey) && jam(dateKey, k) ? '<p class="center">' + esc(mosque().name) + ' · ' + jam(dateKey, k) + '</p>' : ''}
 <div class="note">${k === 'sunrise' ? 'Sunrise marks the end of the Fajr window. It is not one of the five daily prayers.' : { fajr: 2, dhuhr: 4, asr: 4, maghrib: 3, isha: 4 }[k] + ' obligatory rakʿahs · regular daily prayer.'}
 ${k === 'dhuhr' && S.utc(dateKey).getUTCDay() === 5 ? 'Check your mosque for the Friday khutbah and Jumuʿah time.' : ''}</div>
 <div class="stack">${k === 'sunrise' ? '' : btn('reminders', icon('bell') + t.reminders, 'primary')}${btn('settings', icon('settings') + t.settings + ' · ' + S.methods[r.method], 'chip')}</div>`,
  )
}
function settings() {
  dialog(
    t.settings,
    `<form id="settingsForm" class="stack">${placeBtn()}
 ${field('method', t.method, { auto: 'Automatic · ' + S.methods[S.localMethod({ ...st, method: 'auto' })], ...S.methods }, st.method)}
 ${field('asr', t.asr, { auto: 'Automatic by country', Shafi: 'Standard · one shadow length', Hanafi: 'Hanafi · two shadow lengths' }, st.asr)}
 <div class="pair">${field('format', t.format, { 12: '12 h', 24: '24 h' }, st.format)}${field('offset', 'Hijri date ± days', { '-2': '−2', '-1': '−1', 0: '0', 1: '+1', 2: '+2' }, st.offset)}</div>
 <details><summary>High latitudes & minute adjustments</summary><div class="stack">
 ${field('high', 'Twilight', { auto: 'Auto · latitude based', MiddleOfTheNight: 'Middle of the night', SeventhOfTheNight: 'One seventh', TwilightAngle: 'Twilight angle' }, st.high || 'auto')}
 ${field('polar', 'Polar circle', { AqrabBalad: 'Nearest latitude', AqrabYaum: 'Nearest day', Unresolved: 'Leave unavailable' }, st.polar || 'AqrabBalad')}
 <div class="grid3">${S.names.map((k) => `<label>${t[k]}<input required type="number" id="adj_${k}" min="-60" max="60" value="${st.adjust[k] || 0}"></label>`).join('')}</div></div></details>
 <small>Check your mosque’s timetable. Hijri dates use Umm al-Qura by civil day and may differ from local moon sightings.</small>
 <button class="primary">${t.save}</button>${btn('language', icon('globe') + t.language, 'chip')}${btn('about', 'Sources, privacy & reset', 'txt')}</form>`,
  )
  $('#settingsForm').onsubmit = (e) => {
    e.preventDefault()
    for (let k of ['method', 'asr', 'format', 'high', 'polar']) st[k] = $('#' + k).value
    st.offset = +$('#offset').value
    st.adjust = Object.fromEntries(S.names.map((k) => [k, +$('#adj_' + k).value]))
    save()
    go(page)
  }
}
function language() {
  dialog(
    t.language,
    `<div class="stack">${field('ui', t.language, locales, st.lang)}${field('trans', t.quran, translations, readingLang())}<small>Main navigation and daily times are localized. Detailed guides and some settings are in English.</small>${btn('applylang', t.save, 'primary')}</div>`,
  )
  $('#ui').onchange = () => ($('#trans').value = $('#ui').value)
}
const normalize = (x) =>
  x
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u065f\u06d6-\u06ed]/g, '')
    .replace(/ٱ/g, 'ا')
    .replace(/[.,’'\s-]+/g, '')
function choose(c) {
  try {
    S.day(new Date(), c[4])
  } catch {
    toast('Unsupported time zone. Choose a nearby city or enter coordinates.')
    return
  }
  if (st.chosen && locationKey(c) !== locationKey()) {
    st.localPrefs ||= {}
    if (st.places?.some((p) => locationKey(p) === locationKey()))
      st.localPrefs[locationKey()] = {
        method: st.method,
        asr: st.asr,
        high: st.high,
        polar: st.polar,
        adjust: st.adjust,
        offset: st.offset,
      }
    Object.assign(
      st,
      st.localPrefs[locationKey(c)] || {
        method: 'auto',
        asr: 'auto',
        high: 'auto',
        polar: 'AqrabBalad',
        adjust: {},
        offset: 0,
      },
    )
  }
  st.city = c
  st.chosen = true
  save()
  go(page)
}
let searchIndex
async function locationPicker() {
  dialog(
    t.location,
    `<div class="stack"><small>${st.chosen ? '' : 'Default · '}${place()} · ${esc(zone())}</small>
 ${btn('gps', icon('locate-fixed') + t.gps, 'primary')}<small id="geoStatus">Coordinates stay on this device. City times use the city center.</small>
 ${savedPlaces()}<input id="find" type="search" aria-label="${t.searchCity}" placeholder="${t.searchCity}" autocomplete="off">
 <div id="places">Loading…</div>
 <details><summary>Coordinates & time zone</summary><form id="coords" class="stack">
 <div class="pair"><label>Latitude<input id="lat" required type="number" step="any" min="-90" max="90" value="${st.city[2]}"></label><label>Longitude<input id="lon" type="number" required step="any" min="-180" max="180" value="${st.city[3]}"></label></div>
 <label>IANA time zone<input id="tz" placeholder="Auto" value="${esc(zone())}"></label><button class="primary">${t.save}</button></form></details></div>`,
  )
  const coords = () => [$('#lat').valueAsNumber, $('#lon').valueAsNumber]
  $('#coords').oninput = (e) => {
    if (e.target.id !== 'tz') $('#tz').value = ''
  }
  $('#coords').onsubmit = (e) => {
    e.preventDefault()
    choose(['Custom', '', ...coords(), $('#tz').value.trim() || tzlookup(...coords())])
  }
  const input = $('#find'),
    out = $('#places')
  try {
    const rows = await data('cities')
    searchIndex ||= rows.map((c) => [
      normalize(c[0]),
      normalize(c[0] + ' ' + c[6] + ' ' + countries[c[1]] + ' ' + c[5]),
    ])
    function results() {
      let q = normalize(input.value)
      const matches = [],
        other = []
      if (q)
        for (let i = 0; i < rows.length && matches.length < 30; i++) {
          if (searchIndex[i][0].startsWith(q)) matches.push(i)
          else if (other.length < 30 && searchIndex[i][1].includes(q)) other.push(i)
        }
      else
        for (const n of ['Makkah', 'Dhaka', 'London', 'Jakarta', 'New York City', 'Istanbul'])
          matches.push(rows.findIndex((c) => c[0] === n))
      out.innerHTML =
        matches
          .concat(other)
          .filter((i) => i >= 0)
          .slice(0, 30)
          .map((i) => {
            const [name, c, lat, lon, z, a, state] = rows[i]
            return btn(
              'city:' + i,
              `<span>${esc(name)}${state && c === 'US' ? ', ' + esc(state) : ''}</span><small>${esc(countries[c] || c)} · ${lat.toFixed(2)}, ${lon.toFixed(2)}</small>`,
              'place',
            )
          })
          .join('') || '<p>Try a nearby city or enter coordinates below.</p>'
      out.scrollTop = 0
    }
    input.oninput = results
    results()
  } catch {
    out.textContent = 'City list unavailable. Use GPS or enter coordinates below.'
  }
}
function gps() {
  const status = $('#geoStatus')
  if (!navigator.geolocation) {
    status.textContent = 'GPS unavailable. Search for your city below.'
    return
  }
  status.textContent = 'Finding your location…'
  navigator.geolocation.getCurrentPosition(
    async (p) => {
      const { latitude: lat, longitude: lon } = p.coords
      let z = tzlookup(lat, lon),
        nearest,
        dist = Infinity
      try {
        for (const c of await data('cities')) {
          let d = (lat - c[2]) ** 2 + ((lon - c[3]) * Math.cos((lat * Math.PI) / 180)) ** 2
          if (d < dist) {
            nearest = c
            dist = d
          }
        }
      } catch {}
      if (!status.isConnected || !modal.open) return
      choose([dist < 0.1 ? nearest[0] : 'GPS', dist < 1 ? nearest[1] : '', lat, lon, z])
    },
    () => (status.textContent = 'Location unavailable. Search for a city or enter coordinates below.'),
    { timeout: 12000, enableHighAccuracy: true },
  )
}
