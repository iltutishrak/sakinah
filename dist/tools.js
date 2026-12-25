'use strict'
const external = (url, title) =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer" class="txt">${title}${icon('external-link', 15)}</a>`
const refLink = (ref, title) => btn('read:' + ref, title || 'Qur’an ' + ref, 'txt')
function reader() {
  main.innerHTML = `<div class="narrow"><div class="row"><h1>${t.quran}</h1>${ib('language', 'languages', t.language)}</div>
 <section class="panel stack"><div class="row readerTop">${st.last ? btn('read:' + st.last, icon('book-open') + 'Resume ' + st.last, 'chip') : ''}${btn('bookmarks', icon('bookmark') + t.bookmarks + ' · ' + st.marks.length, 'chip')}</div>
 <input id="query" type="search" autocomplete="off" aria-label="${t.search}" placeholder="${t.search} · Al-Fatihah, 2:255, …"><div id="chapters">Loading…</div></section></div>`
  const out = $('#chapters'),
    input = $('#query')
  verseData()
    .then(({ q, tr }) => {
      function results() {
        const key = normalize(input.value)
        let rows = q
          .filter(
            (c) => !key || normalize(c.transliteration + c.name).includes(key) || String(c.id) === key,
          )
          .map((c) =>
            btn(
              'read:' + c.id + ':1',
              `<b>${c.id}</b><span>${c.transliteration}<small>${c.total_verses} verses</small></span><span lang="ar" class="ar">${c.name}</span>`,
              'chapter',
            ),
          )
        if (key)
          for (const c of q) {
            for (const v of c.verses) {
              if (rows.length > 110) break
              const ref = c.id + ':' + v.id,
                meaning = tr?.[c.id - 1][v.id - 1] || ''
              if (key === ref || normalize(v.text).includes(key) || normalize(meaning).includes(key))
                rows.push(
                  btn(
                    'read:' + ref,
                    `<b>${ref}</b><span dir="auto">${esc((normalize(meaning).includes(key) ? meaning : v.text).slice(0, 145))}</span>`,
                    'chapter hit',
                  ),
                )
            }
          }
        out.innerHTML = rows.join('') || 'No results'
      }
      input.oninput = results
      results()
    })
    .catch(() => (out.innerHTML = btn('quran', 'Retry', 'chip')))
}
async function read(ref) {
  modal.close()
  clearInterval(timer)
  page = 'quran'
  header()
  const [c, v] = ref.split(':').map(Number)
  currentSurah = c
  st.last = ref
  save()
  main.innerHTML = '<div class="center">Loading…</div>'
  try {
    const { q, tr, lang } = await verseData()
    if (currentSurah !== c) return
    const surah = q[c - 1]
    main.innerHTML = `<section class="narrow"><div class="row readerNav">${btn('quran', icon('list') + t.quran, 'chip')}${btn('readingOptions', icon('text', 18) + word(5), 'mini')}${ib('language', 'languages', t.language)}</div>
 <div class="center panel stack"><h1>${surah.transliteration}</h1><div class="flex centerTools">
 <select aria-label="Verse" id="jump">${options(Object.fromEntries(surah.verses.map((a) => [a.id, c + ':' + a.id])), v)}</select>
 ${external('https://quran.com/' + c + '/' + v, 'Listen on Quran.com')}</div>
 ${c !== 1 && c !== 9 ? '<div class="ar centerAr" lang="ar">' + q[0].verses[0].text + '</div>' : ''}</div>
 ${surah.verses
   .map((a) => {
     const r = c + ':' + a.id
     return `<article id="a${a.id}" class="readerCard"><div class="row"><b>${r}</b><div class="flex">${ib('pin:' + r, 'book-marked', 'Resume here')}${markBtn(r)}</div></div><p class="ar" lang="ar" dir="rtl">${a.text}</p>${tr ? `<p dir="auto" lang="${lang}">${esc(tr[c - 1][a.id - 1])}</p>` : ''}</article>`
   })
   .join('')}
 <div class="row">${btn('quran', icon('list') + t.quran, 'chip')}${c < 114 ? btn('read:' + (c + 1) + ':1', q[c].transliteration, 'primary') : ''}</div></section>`
    styleReader()
    $('#jump').onchange = (e) => {
      st.last = c + ':' + e.target.value
      save()
      $('#a' + e.target.value).scrollIntoView()
    }
    await document.fonts.ready
    if (currentSurah !== c) return
    if (v === 1) window.scrollTo(0, 0)
    else $('#a' + v)?.scrollIntoView()
  } catch {
    main.innerHTML = btn('quran', 'Translation unavailable. Return to the reader.', 'chip')
  }
}
function bookmarks() {
  dialog(
    t.bookmarks,
    st.marks.map((ref) => `<div class="row">${refLink(ref)}${markBtn(ref)}</div>`).join('') ||
      '<p>Tap a bookmark beside a verse to save it here.</p>',
  )
}
const phrases = [
  ['سُبْحَانَ اللَّهِ', 'SubhanAllah', 'Glory be to Allah'],
  ['الْحَمْدُ لِلَّهِ', 'Alhamdulillah', 'All praise belongs to Allah'],
  ['اللَّهُ أَكْبَرُ', 'Allahu Akbar', 'Allah is greatest'],
  ['أَسْتَغْفِرُ اللَّهَ', 'Astaghfirullah', 'I seek Allah’s forgiveness'],
  ['لَا إِلَٰهَ إِلَّا اللَّهُ', 'La ilaha illa Allah', 'There is no god but Allah'],
]
function tasbih() {
  const [ar, name, en] = phrases[st.phrase]
  main.innerHTML = `<section class="narrow center"><h1>${t.tasbih}</h1><div class="panel stack">
 <div class="pair">${field('phrase', 'Dhikr', Object.fromEntries(phrases.map((a, i) => [i, a[1]])), st.phrase)}${field('goal', 'Target', { 33: 33, 34: 34, 99: 99, 100: 100 }, st.target)}</div>
 <div class="ar centerAr" lang="ar">${ar}</div><p>${en}</p>
 ${btn('count', '', 'counter', 'Count ' + name)}
 <div class="flex centerTools">${ib('undo', 'undo-2', 'Undo')}${btn('reset', icon('rotate-ccw') + t.reset, 'chip')}</div>
 <small>Choose your own count. For a post-prayer sequence, see ${external('https://sunnah.com/muslim:597a', 'Muslim 597a')}.</small></div></section>`
  $('#goal').onchange = (e) => {
    st.target = +e.target.value
    save()
    count(0)
  }
  $('#phrase').onchange = (e) => {
    st.phrase = +e.target.value
    save()
    tasbih()
  }
  count(0)
}
function count(delta) {
  const n = (st.counts[st.phrase] = Math.max(0, (st.counts[st.phrase] || 0) + delta))
  save()
  const b = $('.counter')
  b.style.setProperty('--progress', ((n ? ((n - 1) % st.target) + 1 : 0) / st.target) * 360 + 'deg')
  b.innerHTML = `<strong aria-live="polite">${n}</strong><span>${n && n % st.target === 0 ? t.done : ' / ' + st.target}</span>`
  if (delta > 0 && n % st.target === 0) navigator.vibrate?.(90)
}
const duaRefs = [
  ['For both worlds', '2:201'],
  ['For knowledge', '20:114'],
  ['For parents', '14:41'],
  ['For family', '25:74'],
  ['For forgiveness', '7:23'],
  ['For steadfastness', '3:8'],
  ['In hardship', '21:87'],
  ['For mercy', '23:118'],
  ['For prayer', '14:40'],
]
async function duas() {
  dialog(t.duas, '<div id="dualist">Loading…</div>')
  const el = $('#dualist')
  try {
    const { q, tr } = await verseData()
    el.innerHTML =
      '<div class="stack">' +
      duaRefs
        .map(([title, ref]) => {
          const [c, v] = ref.split(':').map(Number)
          return `<details><summary>${title} · ${ref}</summary><p class="ar" lang="ar" dir="rtl">${q[c - 1].verses[v - 1].text}</p><p dir="auto">${esc(tr?.[c - 1][v - 1] || '')}</p>${refLink(ref)}</details>`
        })
        .join('') +
      `<details><summary>Before sleep & on waking</summary><p class="ar" lang="ar">بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا</p><p>In Your name, O Allah, I die and live.</p><p class="ar" lang="ar">الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ</p><p>Praise belongs to Allah, who restored our life after sleep. To Him we will be raised.</p>${external('https://sunnah.com/bukhari:6324', 'Bukhari 6324')}</details></div>`
  } catch {
    el.innerHTML = btn('duas', 'Retry', 'chip')
  }
}
const datePart = (key, part) => S.hijriNumber(S.shift(key, st.offset), part)
function monthStart(m) {
  let k = today()
  if (datePart(k, 'month') === m) return S.shift(k, 1 - datePart(k, 'day'))
  for (let i = 0; i < 14; i++) {
    k = S.shift(k, 30 - datePart(k, 'day'))
    if (datePart(k, 'day') > 1) k = S.shift(k, 1)
    if (datePart(k, 'month') === m) return S.shift(k, 1 - datePart(k, 'day'))
  }
  throw Error('Hijri calendar unavailable')
}
const fullDate = (k) => days(k, { month: 'short', day: 'numeric', year: 'numeric' })
function calendar() {
  let start = dateKey && page === 'today' ? dateKey : today()
  const ram = monthStart(9),
    hajj = monthStart(12)
  dialog(
    t.calendar,
    `<div class="stack"><input aria-label="Choose date" type="date" min="1901-01-01" max="2099-12-31" id="pick" value="${start}">
 <div id="picked" class="center">${hijri(start)}</div>${btn('picked', t.times, 'primary')}
 ${btn('month:' + start, icon('calendar-days') + word(1), 'chip')}<h3>Islamic dates</h3>
 ${[
   ['Ramadan', ram, 'fasting'],
   [
     'Eid al-Fitr',
     S.shift(monthStart(9), datePart(S.shift(ram, 29), 'month') === 9 ? 30 : 29),
     'fasting',
   ],
   ['Hajj begins', S.shift(hajj, 7), 'hajj'],
   ['Arafah', S.shift(hajj, 8), 'hajj'],
   ['Eid al-Adha', S.shift(hajj, 9), 'hajj'],
 ]
   .map(([label, k, act]) => btn(act, label + ' · ' + fullDate(k), 'chip'))
   .join('')}
 <small>Estimated civil dates. Islamic nights begin at sunset. Follow local moon announcements and official Saudi dates for Hajj.</small></div>`,
  )
  $('#pick').oninput = (e) => {
    $('#picked').textContent = e.target.value && e.target.validity.valid ? hijri(e.target.value) : ''
  }
}
function night() {
  let key = today(),
    r = S.calc(key, st)
  if (new Date() < r.times.fajr) {
    key = S.shift(key, -1)
    r = S.calc(key, st)
  }
  const next = S.calc(S.shift(key, 1), st)
  const start = +r.times.sunset,
    end = +next.times.fajr
  dialog(
    t.tahajjud,
    !r.valid || !next.valid || start >= end
      ? 'Check your local timetable.'
      : `<div class="stack">${placeBtn()}<p>Night following ${fullDate(key)} · sunset to next Fajr</p>
 <div class="pair"><div class="note">Midpoint<h2>${time(new Date((start + end) / 2))}</h2></div><div class="note">Last third starts<h2>${time(new Date(end - (end - start) / 3))}</h2></div></div>
 <p>Set aside quiet time for prayer and supplication before Fajr at ${time(new Date(end))}.</p>${external('https://sunnah.com/bukhari:1145', 'Bukhari 1145')}</div>`,
  )
}
function fasting() {
  const start = monthStart(9),
    key = today(),
    r = S.calc(key, st)
  const period = Array.from({ length: 30 }, (_, i) => S.shift(start, i)).filter(
    (k) => datePart(k, 'month') === 9,
  )
  const done = period.filter((k) => st.fasts?.includes(k)).length
  const eid =
    (datePart(key, 'month') === 10 && datePart(key, 'day') === 1) ||
    (datePart(key, 'month') === 12 && datePart(key, 'day') === 10)
  dialog(
    'Ramadan · ' + t.fasting,
    `<div class="stack">${placeBtn()}
 <div><h3>${t.today} · ${fullDate(key)}</h3>
 ${eid ? '<p class="note">Estimated Eid day. Fasting is prohibited on Eid. Confirm locally.</p>' : r.valid ? `<div class="pair"><div class="note">Suhoor ends · Fajr<h2>${time(r.times.fajr)}</h2></div><div class="note">Iftar · sunset<h2>${time(r.times.sunset)}</h2></div></div>` : 'Check your mosque timetable.'}
 <small>${r.high ? 'High latitude · ' : ''}Estimated local dawn and sunset. Verify iftar with your mosque, especially where Maghrib is observed later or at high latitudes. ${refLink('2:187')}</small></div>
 <div class="pair">${btn('tahajjud', t.tahajjud, 'chip')}${btn('fitr', 'Zakat al-Fitr', 'chip')}</div>
 <details><summary>Night worship & Qur’an plan</summary><p>After Isha, check your mosque for Tarawih. Seek Laylat al-Qadr in the last ten nights, especially the odd nights. ${external('https://sunnah.com/bukhari:2022', 'Bukhari 2022')}</p><p class="note">A 30-day reading plan covers one juz per day. If the month lasts 29 days, split the final juz across earlier days.</p>${btn('plan', 'Open reading plan', 'primary')}</details>
 ${iftarDua()}
 <details><summary>Suhoor & sunset reminders</summary><div class="stack">
 ${field('beforeFast', 'Suhoor reminder before Fajr', { 15: '15 minutes', 30: '30 minutes', 45: '45 minutes', 60: '1 hour' }, 30)}
 <small>Includes estimated sunset alerts for this Ramadan. Confirm dates and iftar locally. Remove old events before importing again.</small>
 ${btn('ramadanExport', icon('download') + 'Download Ramadan .ics', 'chip')}</div></details>
 <div class="row"><h3>Ramadan · ${fullDate(start)}</h3><b id="fastTotal">${done} / ${period.length}</b></div>
 <small>Record completed fasts. Dates are estimates. Confirm the start and end locally, and adjust the Hijri offset in Settings.</small>
 <table><thead><tr><th>Day</th><th>Fajr</th><th>Sunset</th><th>Fast</th></tr></thead><tbody>
 ${period
   .map((k, i) => {
     const result = S.calc(k, st)
     return `<tr class="${k === key ? 'current' : ''}"><td>${i + 1} · ${days(k, { month: 'short', day: 'numeric' })}</td><td>${result.valid ? time(result.times.fajr) : '—'}</td><td>${result.valid ? time(result.times.sunset) : '—'}</td><td>${k > key ? '—' : btn('fast:' + k, icon(st.fasts?.includes(k) ? 'circle-check' : 'circle'), 'round', 'Fast ' + k)}</td></tr>`
   })
   .join('')}
 </tbody></table></div>`,
  )
}
function reminders() {
  dialog(
    t.reminders,
    `<div class="stack">${placeBtn()}${alertsPanel()}<strong>Optional calendar export</strong><small>These settings apply only to calendar downloads.</small>
 ${btn('allFive', 'All five at start', 'chip')}
 ${personalAlerts()}
 <label class="line row">Calendar length<select id="days">${options({30:'30 days',90:'90 days',365:'365 days'},30)}</select></label>
 ${btn('ics', icon('download') + 'Download .ics', 'primary')}<small>On iPhone, import into a separate Sakinah calendar. If you only see a preview, email the file to yourself and open it in Apple Mail. Check tomorrow’s alerts and allow Calendar notifications. Replace the calendar when it ends or you change cities or settings.</small></div>`,
  )
  initDelivery()
  $('#skipFri').onchange = (e) => {
    st.skipFri = e.target.checked
    save()
  }
  $('#bellList').onchange = () => {
    st.leads = Object.fromEntries(S.prayers.map((k) => [k, +$('#lead-' + k).value]))
    st.bells = [...document.querySelectorAll('#bellList input:checked')].map((e) => e.value)
    if (st.bells.length) $('#bellList small')?.remove()
    save()
    if (page === 'today') {
      schedule()
      $('.glass').innerHTML = icon((st.direct || st.foreground || st.bells.includes(upcoming?.name)) ? 'bell-ring' : 'bell')
    }
  }
}
function ics() {
  if (!st.bells.length) {
    if (!$('#bellList small'))
      $('#bellList').insertAdjacentHTML('beforeend', '<small>Choose at least one prayer.</small>')
    return
  }
  st.leads = Object.fromEntries(S.prayers.map((k) => [k, +$('#lead-' + k).value]))
  save()
  const events = []
  const start = today()
  const days = +$('#days').value
  for (let i = 0; i < days; i++) {
    const key = S.shift(start, i),
      r = S.calc(key, st)
    if (!r.valid) return toast('Some dates have no valid times. Check your settings.')
    for (const { name, date } of r.events) {
      if (!st.bells.includes(name) || +date - leadTime(name) * 60000 <= Date.now()) continue
      if (name === 'dhuhr' && st.skipFri && S.utc(key).getUTCDay() === 5) continue
      events.push({ uid: key + name, name: t[name], date, early: leadTime(name) })
    }
  }
  exportEvents(events, 'Sakinah')
}
function exportEvents(events, prefix) {
  const stamp = (d) => d.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sakinah//Prayer//EN', 'CALSCALE:GREGORIAN']
  for (const { uid, name, date, early } of events) {
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + uid + '@sakinah.local',
      'DTSTAMP:' + stamp(new Date()),
      'DTSTART:' + stamp(date),
      'DURATION:PT5M',
      'SUMMARY:' + name,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:' + name,
      'TRIGGER:-PT' + early + 'M',
      'END:VALARM',
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR', '')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }))
  a.download = prefix + '-' + today() + '.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 15000)
  modal.close()
}
const starts =
  '1:1 2:142 2:253 3:93 4:24 4:148 5:82 6:111 7:88 8:41 9:93 11:6 12:53 15:1 17:1 18:75 21:1 23:1 25:21 27:56 29:46 33:31 36:28 39:32 41:47 46:1 51:31 58:1 67:1 78:1'.split(
    ' ',
  )
function plan() {
  dialog(
    'Qur’an reading plan',
    `<small>Tap a reference to read. Check each juz after reading up to the next starting point.</small>
 ${starts.map((ref, i) => `<div class="row line"><label class="flex"><input type="checkbox" data-progress="juz" value="${i}" ${st.juz?.includes(i) ? 'checked' : ''}>Juz ${i + 1}</label>${refLink(ref)}</div>`).join('')}`,
  )
}
function pilgrimage(type = 'hajj') {
  const umrah = type === 'umrah'
  const steps = umrah
    ? [
        [
          'Ihram',
          'Confirm your miqat before travel. Enter ihram with the intention for Umrah and recite the Talbiyah.',
        ],
        [
          'Tawaf',
          'Make seven circuits around the Kaaba, beginning at the Black Stone line with the Kaaba to your left.',
        ],
        ['After tawaf', 'Pray two rakʿahs where permitted without obstructing others.'],
        [
          'Saʿi',
          'Walk seven lengths between Safa and Marwah. Start at Safa. One crossing is one length, ending the seventh at Marwah.',
        ],
        [
          'Completion',
          'Have the hair shaved or shortened as applicable. Ask your guide about the details of leaving ihram.',
        ],
      ]
    : [
        [
          'Before travel',
          'Confirm authorization, group meeting point, identification and transport. Ask your guide about your miqat, ihram and pilgrimage type.',
        ],
        [
          'Arrival · Tamattuʿ',
          'Perform Umrah and leave ihram. For Qiran or Ifrad, follow your guide’s different sequence.',
        ],
        ['8 Dhul Hijjah · Mina', 'Enter ihram for Hajj if needed. Travel with your group to Mina.'],
        [
          '9 · Arafah',
          'Confirm the boundary and attendance time with your guide. Devote time to prayer and duʿa.',
        ],
        [
          'After sunset · Muzdalifah',
          'Move with your group, pray Maghrib and Isha, and follow instructions for the overnight stay.',
        ],
        [
          '10 · Eid al-Adha',
          'Stone Jamrat al-Aqabah at the assigned time. Arrange the sacrifice if required, and shave or shorten the hair as appropriate.',
        ],
        ['Makkah', 'Complete Tawaf al-Ifadah and Saʿi if due. Confirm the stages of leaving ihram.'],
        [
          '11–13 · Mina',
          'Follow your group’s schedule for the nights at Mina and stoning all three Jamarat. Confirm whether you depart on the 12th or 13th.',
        ],
        ['Departure', 'Check whether farewell tawaf applies before leaving Makkah.'],
      ]
  dialog(
    'Hajj & Umrah',
    `<div class="stack"><div class="pair">${btn('hajj', 'Hajj', umrah ? 'chip' : 'primary')}${btn('umrah', 'Umrah', umrah ? 'primary' : 'chip')}</div>
 <small>${umrah ? 'Umrah overview' : 'Tamattuʿ overview · 8 Dhul Hijjah ≈ ' + fullDate(S.shift(monthStart(12), 7))}. Follow Saudi announcements, crowd controls and your authorized guide. This checklist cannot determine ritual validity or exceptions.</small>
 ${btn('rounds', 'Tawaf & Saʿi counters', 'chip')}${pilgrimageDuas()}
 ${steps.map(([label, body], i) => `<label class="step"><input type="checkbox" data-progress="${type}" value="${i}" ${st[type]?.includes(i) ? 'checked' : ''}><span><strong>${label}</strong><small>${body}</small></span></label>`).join('')}
 ${external('https://umrah.nusuk.sa/Journey', 'Nusuk · Umrah')}${external('https://hajj.nusuk.sa/', 'Nusuk · Hajj')}${external('https://www.islamic-relief.org.uk/resources/knowledge-base/five-pillars-of-islam/hajj/step-by-step-hajj-guide/', 'Hajj guide · Islamic Relief')}</div>`,
  )
}
function rounds() {
  dialog(
    'Tawaf & Saʿi',
    `<div class="stack"><small>Record each completed circuit or length only when safe to do so. Keep your attention on your surroundings.</small>
 ${['Tawaf', 'Saʿi']
   .map((name, i) => {
     let n = st['round' + i] || 0
     return `<section class="panel center stack"><h2 class="centerTools">${name} · ${n} / 7</h2><div class="pair">${btn('minus:' + i, icon('minus'), 'chip', 'Undo ' + name)}${btn('plus:' + i, n === 7 ? t.done : icon('plus'), 'primary', 'Record ' + name)}</div>${btn('zero:' + i, t.reset, 'txt')}</section>`
   })
   .join('')}
 ${btn('hajj', 'Hajj & Umrah', 'chip')}</div>`,
  )
}
modal.addEventListener('change', (e) => {
  const key = e.target.dataset.progress
  if (key) {
    st[key] = toggle(st[key] || [], +e.target.value)
    save()
  }
})
function zakat(fitr = false) {
  const fields = fitr
    ? ['People covered', 'Local amount per person']
    : [
        'Cash & savings',
        'Zakatable gold & silver',
        'Other eligible assets',
        'Eligible deductions',
        'Current nisab in the same currency',
      ]
  dialog(
    t.zakat,
    `<div class="stack"><div class="pair">${btn('zakat', 'Zakat al-Mal', fitr ? 'chip' : 'primary')}${btn('fitr', 'Zakat al-Fitr', fitr ? 'primary' : 'chip')}</div>
 <p>${fitr ? 'For payment by value where accepted, use your local authority’s rate. Arrange distribution before the Eid prayer. Ask locally about food, eligibility and who is covered.' : 'Estimate for simple monetary wealth after a lunar year. Use the same currency throughout. Confirm nisab, eligibility, debts, jewelry and investment treatment with a qualified local scholar.'}</p>
 <form class="stack" id="wealth" autocomplete="off">${fields.map((name, i) => `<label>${name}<input type="number" inputmode="decimal" id="value${i}" min="${i === fields.length - 1 ? '0.000001' : fitr ? 1 : 0}" step="${fitr && i === 0 ? 1 : 'any'}" ${fitr || i === fields.length - 1 ? 'required' : ''} placeholder="${i === fields.length - 1 ? 'Required' : '0'}"></label>`).join('')}
 <button class="primary">Calculate estimate</button><output aria-live="polite" id="amount"></output></form>
 <small>Amounts are never saved by Sakinah. ${external('https://www.islamic-relief.org.uk/giving/islamic-giving/' + (fitr ? 'ramadan/zakat-al-fitr/' : 'zakat/zakat-facts/'), 'Islamic Relief guidance')}</small></div>`,
  )
  $('#wealth').oninput = () => ($('#amount').textContent = '')
  $('#wealth').onsubmit = (e) => {
    e.preventDefault()
    const [a, b, c, d, n] = fields.map((_, i) => +$('#value' + i).value),
      net = Math.max(0, a + b + c - d)
    const amount = fitr ? a * b : net >= n ? net * 0.025 : 0
    const display = (n) =>
      n.toLocaleString(st.lang, { minimumFractionDigits: 2, maximumFractionDigits: 3 })
    $('#amount').innerHTML = Number.isFinite(amount)
      ? `<div class="note">${fitr ? a + ' × ' + display(b) : 'Net ' + display(net) + (net >= n ? ' × 2.5%' : ' · below nisab')}<h2>Estimate · ${display(amount)}</h2></div>`
      : 'Review amounts.'
    $('#amount').scrollIntoView({ block: 'nearest' })
  }
}
function fundamentals() {
  dialog(
    'Five pillars',
    `<div class="stack">
 <p><b>Shahadah</b> · Testify that there is no deity worthy of worship except Allah and that Muhammad is His messenger.</p>
 <p class="ar" lang="ar" dir="rtl">أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ</p>
 ${btn('guide', 'Salah · daily prayers', 'chip')}${btn('zakat', 'Zakat · obligatory giving', 'chip')}${btn('fasting', 'Sawm · fasting in Ramadan', 'chip')}${btn('hajj', 'Hajj · pilgrimage for those able', 'chip')}
 ${external('https://sunnah.com/bukhari:8', 'Bukhari 8')} ${refLink('3:97')}</div>`,
  )
}
function guide() {
  dialog(
    t.guide,
    `<div class="stack">
 <h3>Preparing for prayer</h3><p>One narrated way to make wudu is to wash the hands, rinse the mouth and nose, wash the face and arms through the elbows, wipe the head, then wash the feet through the ankles. Learn the details of purification in your school.</p>
 <div class="row">${refLink('5:6')}${external('https://sunnah.com/bukhari:164', 'Bukhari 164')}</div>
 <h3>Regular obligatory rakʿahs</h3><p>Fajr 2 · Dhuhr 4 · Asr 4 · Maghrib 3 · Isha 4</p>
 <p>Check the time, cleanliness and covering. Face the Qibla and intend the prayer. Start with the takbir. In each unit, stand if able, recite, bow, return upright, then prostrate twice with a sitting between. Pause calmly in each position.</p>
 <p>Learn the recitations, seated testimony and closing salam with a teacher. This outline leaves out details that differ by school, travel and ability.</p>
 <div class="row">${refLink('1:1', 'Al-Fatihah')}${external('https://sunnah.com/bukhari:757', 'Bukhari 757')}</div>
 <p>For Friday prayer, check your mosque’s khutbah and congregation schedule. ${refLink('62:9')}</p>
 <div class="pair">${btn('qibla', t.qibla, 'chip')}${btn('mosques', t.mosques, 'chip')}</div></div>`,
  )
}
function mosques() {
  const [, , lat, lon] = st.city
  dialog(
    t.mosques,
    `<div class="stack">${placeBtn()}${btn('myMosque', word(0), 'primary')}<p>Search around the selected coordinates. Opening Google Maps shares this location with Google. Confirm prayer and Jumuʿah times with the mosque.</p>
 ${external('https://www.google.com/maps/search/mosque/@' + lat.toFixed(4) + ',' + lon.toFixed(4) + ',14z', 'Search Google Maps')}</div>`,
  )
}
function about() {
  dialog(
    'About Sakinah',
    `<div class="stack"><p>Prayer times use ${external('https://github.com/batoulapps/adhan-js', 'Adhan JS')} and your selected time zone. They are estimates. City centers, twilight rules and local conventions can affect results. Verify with your mosque. This app has no formal scholarly certification.</p>
 <p>Coordinates, bookmarks and worship logs stay in this browser. No app account, advertising or analytics. Device location is used only on request. Optional direct alerts send your push subscription and prayer times to the delivery service. Turn them off in Reminders to delete the schedule. External links are subject to their own privacy policies.</p>
 <p>Qur’an text and translations from ${external('https://github.com/risan/quran-json', 'Risan Bagja Pradana · Quran JSON 3.1.2')} (CC BY-SA 4.0). Cities adapted from ${external('https://www.geonames.org/', 'GeoNames')} (CC BY 4.0).</p>
 <a class="txt" href="credits.txt" target="_blank">Translation credits & licenses</a>
 <a class="chip" href="${sourceLink}" download>${icon('download')}Open-source project · ZIP</a>
 <small>For offline use, add the app to your home screen when supported, or extract the ZIP and open dist/index.html. Save individual translations by opening them online first.</small>
 ${btn('erase', 'Clear saved data on this device', 'txt')}</div>`,
  )
}
function season(key) {
  const m = datePart(key, 'month'),
    d = datePart(key, 'day')
  if (m === 9) {
    const r = S.calc(key, st)
    return btn(
      'fasting',
      icon('moon-star') +
        'Ramadan · ' +
        d +
        (r.valid ? ' · Fajr ' + time(r.times.fajr) + ' · Sunset ' + time(r.times.sunset) : ''),
      'season',
    )
  }
  if (m === 12 && d <= 13)
    return btn('hajj', icon('map') + 'Dhul Hijjah · ' + d + ' · Hajj & Umrah', 'season')
  if (m === 10 && d === 1)
    return btn('fitr', icon('hand-coins') + 'Eid al-Fitr · Check local announcements', 'season')
  return ''
}
const routes = {
  location: locationPicker,
  gps,
  settings,
  language,
  reminders,
  openAlerts() {
    st.foreground=!st.foreground
    save()
    scheduleBanner()
    initDelivery()
    toast(st.foreground?'All five in-app alerts on while open.':'In-app alerts off.')
  },
  enablePush:()=>updatePush('enable'),
  stopPush:()=>updatePush('disable'),
  retryPush:()=>updatePush(st.direct.mark!==configMark()||st.direct.until<Date.now()?'sync':'test'),
  allFive() {
    for (const box of document.querySelectorAll('#bellList input')) {
      box.checked = true
      $('#lead-' + box.value).value = '0'
    }
    st.skipFri = $('#skipFri').checked = false
    $('#bellList').onchange()
  },
  ics,
  about,
  calendar,
  duas,
  mosques,
  fasting,
  tahajjud: night,
  plan,
  rounds,
  guide,
  bookmarks,
  fundamentals,
  hajj: () => pilgrimage(),
  umrah: () => pilgrimage('umrah'),
  zakat: () => zakat(),
  fitr: () => zakat(true),
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]')
  if (!b) return
  const [act, ...args] = b.dataset.act.split(':'),
    arg = args.join(':')
  if (['today', 'quran', 'qibla', 'tasbih', 'more'].includes(act)) return go(act)
  if (Object.hasOwn(routes, act)) return routes[act]()
  switch (act) {
    default:
      dailyAction(act, arg, b)
      break
    case 'close':
      modal.close()
      break
    case 'city':
      choose(cities[+arg])
      break
    case 'applylang': {
      const back = currentSurah ? st.last : null
      st.lang = $('#ui').value
      st.trans = $('#trans').value
      if (navigator.serviceWorker?.controller) cacheSelectedTranslation()
      t = dictionary(st.lang)
      save()
      if (back) read(back)
      else go(page)
      break
    }
    case 'prev':
    case 'next':
    case 'return':
      dateKey = act === 'return' ? today() : S.shift(dateKey, act === 'next' ? 1 : -1)
      schedule()
      break
    case 'picked': {
      const p = $('#pick')
      if (!p.value || !p.reportValidity()) return
      const d = p.value
      go('today')
      dateKey = d
      schedule()
      $('#schedule').scrollIntoView()
      break
    }
    case 'prayer':
      prayer(arg)
      break
    case 'tracker':
      if (page !== 'today') go('today')
      $('#tracker').scrollIntoView({ behavior: 'smooth' })
      break
    case 'log':
      track(arg)
      break
    case 'logday':
      logDay = arg
      tracking()
      break
    case 'read':
      read(arg)
      break
    case 'retry':
      daily()
      break
    case 'mark':
      st.marks = toggle(st.marks, arg)
      save()
      if (modal.open) {
        bookmarks()
        reader()
      } else b.outerHTML = markBtn(arg)
      break
    case 'pin':
      clearTimeout(progressTimer)
      st.last = arg
      save()
      toast('Saved reading position · ' + arg)
      break
    case 'count':
      count(1)
      break
    case 'undo':
      count(-1)
      break
    case 'reset':
      count(-Infinity)
      break
    case 'fast':
      st.fasts = toggle(st.fasts || [], arg)
      save()
      {
        const top = modal.scrollTop
        fasting()
        modal.scrollTop = top
      }
      break
    case 'plus':
    case 'minus':
    case 'zero': {
      const k = 'round' + arg
      st[k] = act === 'zero' ? 0 : Math.min(7, Math.max(0, (st[k] || 0) + (act === 'plus' ? 1 : -1)))
      save()
      rounds()
      break
    }
    case 'erase':
      dialog(
        'Clear all saved data?',
        `<div class="stack"><p>This deletes your location, settings, bookmarks, counters and all progress on this device.</p>${btn('confirmErase', 'Clear data', 'primary')}${btn('close', 'Cancel', 'chip')}</div>`,
      )
      break
    case 'confirmErase':
      if(st.direct || pendingPush)return toast('Turn off direct notifications from the bell before clearing data.')
      localStorage.removeItem(storage)
      location.reload()
      break
  }
})
const shortcut = location.hash.slice(1)
go(['quran', 'qibla', 'tasbih'].includes(shortcut) ? shortcut : 'today')
async function cacheSelectedTranslation() {
  const lang = readingLang()
  if (locales[lang] || !translations[lang] || !('caches' in window)) return
  try {
    const url = 'data/' + lang + '.js'
    const cache = await caches.open('sakinah-static-v8')
    if (!(await cache.match(url))) await cache.add(url)
  } catch {
    console.warn('Translation not saved offline.')
  }
}
if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') {
  const workers=navigator.serviceWorker
  let previous=workers.controller
  let lastCheck=0
  function warmOffline(){
    workers.controller?.postMessage('fill-offline')
    cacheSelectedTranslation()
  }
  workers.addEventListener('controllerchange',()=>{
    warmOffline()
    if(previous && previous!==workers.controller){
      if(page==='qibla' && !modal.open) location.replace('./qibla.html')
      else toast('Update ready. Reopen Sakinah to use the latest version.')
    }
    previous=workers.controller
  })
  workers.register('./sw.js',{updateViaCache:'none'})
    .then(async reg=>{
      await workers.ready
      warmOffline()
      const check=()=>{
        if(!document.hidden && navigator.onLine && Date.now()-lastCheck>3600000){
          lastCheck=Date.now()
          reg.update().catch(()=>{})
        }
      }
      document.addEventListener('visibilitychange',check)
      window.addEventListener('online',check)
      check()
    })
    .catch(() => console.warn('Offline storage unavailable'))
}
