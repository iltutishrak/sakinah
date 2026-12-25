'use strict'
// A saved mosque is a personal timetable, never a substitute for the calculated start time.
const words = {
  en: [
    'My mosque',
    'Month',
    'Pause this day',
    'Resume tracking',
    'Save place',
    'Reading options',
    'Iqamah',
    'Saved places',
  ],
  ar: [
    'مسجدي',
    'الشهر',
    'إيقاف هذا اليوم',
    'استئناف المتابعة',
    'حفظ المكان',
    'خيارات القراءة',
    'الإقامة',
    'الأماكن المحفوظة',
  ],
  bn: [
    'আমার মসজিদ',
    'মাস',
    'আজকের হিসাব বন্ধ',
    'আবার চালু',
    'স্থান সংরক্ষণ',
    'পড়ার ধরন',
    'জামাত',
    'সংরক্ষিত স্থান',
  ],
  id: [
    'Masjid saya',
    'Bulan',
    'Jeda hari ini',
    'Lanjutkan',
    'Simpan lokasi',
    'Pengaturan baca',
    'Ikamah',
    'Lokasi tersimpan',
  ],
  tr: [
    'Camim',
    'Ay',
    'Günü duraklat',
    'Devam et',
    'Konumu kaydet',
    'Okuma ayarları',
    'Kamet',
    'Kayıtlı yerler',
  ],
  fr: [
    'Ma mosquée',
    'Mois',
    'Suspendre ce jour',
    'Reprendre',
    'Enregistrer',
    'Lecture',
    'Iqama',
    'Lieux enregistrés',
  ],
  ur: [
    'میری مسجد',
    'مہینہ',
    'آج کا وقفہ',
    'دوبارہ شروع',
    'مقام محفوظ کریں',
    'مطالعہ',
    'اقامت',
    'محفوظ مقامات',
  ],
}
const word = (i) => words[st.lang][i]
const locationKey = (c = st.city) => [c[2].toFixed(4), c[3].toFixed(4), c[4]].join('/')
const mosque = () => st.mosques?.[locationKey()]
const activeMosque = (k) => (mosque()?.from <= k && mosque()?.until >= k ? mosque() : null)
function localClock(hhmm) {
  if (!hhmm) return ''
  return S.fmt(
    'UTC',
    {
      hour: st.format === '12' ? 'numeric' : '2-digit',
      minute: '2-digit',
      hourCycle: st.format === '12' ? 'h12' : 'h23',
    },
    st.lang,
  ).format(new Date('2026-01-01T' + hhmm + ':00Z'))
}
function jam(k, name) {
  const m = activeMosque(k)
  if (!m || name === 'sunrise') return ''
  const fri = name === 'dhuhr' && S.utc(k).getUTCDay() === 5
  const value = fri ? m.friday : m[name]
  if (!value) return ''
  const h = S.fmt(zone(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, 'en-GB').format(
    S.calc(k, st).times[name],
  )
  return (
    '<small class="jam">' +
    (fri ? 'Jumuʿah' : word(6)) +
    ' ' +
    localClock(value) +
    (h > value && !fri ? ' · Check' : '') +
    '</small>'
  )
}
function mosqueEditor() {
  const m = mosque() || {},
    k = today()
  dialog(
    word(0),
    `<form id="mosqueForm" class="stack">${placeBtn()}
 <small>Enter your mosque’s local congregation times. Prayer starts and reminders stay separate. Recheck when the mosque changes its schedule.</small>
 <label>${word(0)}<input id="masjid" placeholder="Mosque name" maxlength="56" value="${esc(m.name || '')}" required></label>
 <div class="pair">${[...S.prayers, 'friday'].map((a) => `<label>${t[a] || 'Jumuʿah'}<input type="time" id="jam-${a}" value="${m[a] || ''}"></label>`).join('')}</div>
 <div class="pair"><label>From<input type="date" required id="startDay" value="${m.from || k}"></label><label>Through<input type="date" required id="endDay" value="${m.until || S.shift(k, 6)}"></label></div>
 <small>Replacing a timetable only affects this location. Leave unknown times blank. On Fridays only the Jumuʿah entry is shown for the midday congregation.</small>
 <button class="primary">${t.save}</button>
 ${m.name ? btn('clearMosque', 'Remove timetable', 'txt') : ''}
 ${btn('mosques', icon('map-pin') + t.mosques, 'chip')}</form>`,
  )
  $('#mosqueForm').onsubmit = (e) => {
    e.preventDefault()
    const name = $('#masjid').value.trim(),
      from = $('#startDay').value,
      until = $('#endDay').value
    const entries = Object.fromEntries([...S.prayers, 'friday'].map((a) => [a, $('#jam-' + a).value]))
    if (!name || !Object.values(entries).some(Boolean) || from > until || until < k)
      return toast('Enter a name, a time and a valid date range ending today or later.')
    st.mosques ||= {}
    st.mosques[locationKey()] = { name, from, until, ...entries }
    save()
    go('today')
    dateKey = from > k ? from : k
    schedule()
  }
}
function savedPlaces() {
  const saved = st.places || []
  return `<div class="savedPlaces">${saved.length ? '<small>' + word(7) + '</small>' : ''}${saved.map((c, i) => `<div class="row">${btn('usePlace:' + i, esc(c[0]) + ' · ' + esc(c[4]), 'txt')}${ib('forgetPlace:' + i, 'x', 'Remove ' + c[0])}</div>`).join('')}
 ${saved.length < 8 && !saved.some((c) => locationKey(c) === locationKey()) ? btn('keepPlace', icon('star', 16) + word(4) + ' · ' + esc(st.city[0]), 'txt') : ''}</div>`
}
function monthView(selected = dateKey || today()) {
  const start = selected.slice(0, 7) + '-01'
  const after = S.shift(start, 31).slice(0, 7) + '-01'
  const prev = S.shift(start, -1)
  let rows = ''
  for (let k = start; k < after; k = S.shift(k, 1)) {
    const r = S.calc(k, st)
    rows += `<tr class="${k === today() ? 'current' : ''}"><td>${btn('openDay:' + k, k.slice(-2), 'txt', fullDate(k))}</td>${r.events.map((e) => '<td>' + (r.valid ? S.fmt(zone(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, st.lang).format(e.date) : '—') + '</td>').join('')}</tr>`
  }
  dialog(
    t.times,
    `<div class="stack"><div class="row">${ib('month:' + prev, 'chevron-left', 'Previous month')}<b>${days(start, { month: 'long', year: 'numeric' })}</b>${ib('month:' + after, 'chevron-right', 'Next month')}</div>
 <small>${place()} · 24 h · ${S.methods[S.localMethod(st)]}. Tap a day for details.${Math.abs(st.city[2]) > 48 ? ' Confirm high-latitude estimates locally.' : ''}</small>
 <div class="tableScroll"><table class="monthTable"><thead><tr><th>#</th>${S.names.map((a) => '<th>' + t[a] + '</th>').join('')}</tr></thead><tbody>${rows}</tbody></table></div></div>`,
  )
  modal.classList.add('wide')
}
function readingOptions() {
  dialog(
    word(5),
    `<div class="stack">
 <div class="pair">${field('textSize', 'Arabic size', { 28: '28', 34: '34', 40: '40', 48: '48', 56: '56' }, st.textSize || 34)}
 ${field('paper', 'Background', { light: 'Light', sand: 'Warm', ink: 'Night' }, st.paper || 'light')}</div>
 <article class="readerCard example"><p class="ar" dir="rtl" lang="ar">${quran[0].verses[0].text}</p></article>
 <label class="flex"><input type="checkbox" id="autoResume" ${st.autoResume !== false ? 'checked' : ''}>Remember my reading position as I scroll</label>
 <label class="flex"><input type="checkbox" id="practice" ${st.practice ? 'checked' : ''}>Practice by revealing one verse at a time</label>
 ${btn('readStyle', t.save, 'primary')}</div>`,
  )
  const preview = () => {
    $('.example').dataset.paper = $('#paper').value
    $('.example').style.setProperty('--arabic', $('#textSize').value + 'px')
  }
  $('#paper').onchange = $('#textSize').onchange = preview
  preview()
}
let progressTimer
function readerPosition() {
  if (!currentSurah || modal.open || st.autoResume === false) return
  const c = currentSurah
  clearTimeout(progressTimer)
  progressTimer = setTimeout(() => {
    if (currentSurah !== c || st.autoResume === false || modal.open) return
    const y = Math.max(105, ($('.readerNav')?.getBoundingClientRect().bottom || 0) + 12)
    const a = [...document.querySelectorAll('article[id^=a]')].find(
      (e) => e.getBoundingClientRect().bottom >= y,
    )
    if (a) {
      st.last = c + ':' + a.id.slice(1)
      $('#jump').value = a.id.slice(1)
      save()
    }
  }, 400)
}
window.addEventListener('scroll', readerPosition, { passive: true })
function styleReader() {
  main.dataset.paper = st.paper || 'light'
  main.style.setProperty('--arabic', (st.textSize || 34) + 'px')
  if (st.practice)
    for (const card of document.querySelectorAll('.readerCard[id]')) {
      card.classList.add('covered')
      card.insertAdjacentHTML('beforeend', btn('reveal', 'Reveal verse', 'chip'))
    }
}
function dailyAction(act, arg, b) {
  switch (act) {
    case 'openDay':
      modal.close()
      if (page !== 'today') go('today')
      dateKey = arg
      schedule()
      break
    case 'month':
      monthView(arg || dateKey || today())
      break
    case 'myMosque':
      mosqueEditor()
      break
    case 'clearMosque':
      delete st.mosques[locationKey()]
      save()
      go('today')
      break
    case 'pauseDay': {
      const key = logDay || today()
      st.paused = toggle(st.paused || [], key)
      save()
      tracking()
      break
    }
    case 'keepPlace':
      st.places = [...(st.places || []), st.city.slice(0, 5)]
      save()
      locationPicker()
      break
    case 'usePlace':
      choose(st.places[+arg])
      break
    case 'forgetPlace':
      if (st.localPrefs) delete st.localPrefs[locationKey(st.places[+arg])]
      st.places.splice(+arg, 1)
      save()
      locationPicker()
      break
    case 'readingOptions':
      readingOptions()
      break
    case 'readStyle':
      st.textSize = +$('#textSize').value
      st.paper = $('#paper').value
      st.autoResume = $('#autoResume').checked
      st.practice = $('#practice').checked
      save()
      read(st.last)
      break
    case 'reveal':
      b.textContent = b.closest('article').classList.toggle('covered') ? 'Reveal verse' : 'Hide verse'
      break
    case 'ramadanExport':
      ramadanExport()
      break
    case 'install':
      installHelp()
      break
    case 'installNow':
      installNow()
      break
  }
}
let installEvent
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  installEvent = e
})
window.addEventListener('appinstalled', () => {
  installEvent = null
  modal.close()
  toast('Sakinah added')
})
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone
function installHelp() {
  dialog(
    'Sakinah on your phone',
    `<div class="stack">
 ${installed() ? '<b>Running as a web app</b>' : installEvent ? btn('installNow', icon('download') + 'Install Sakinah', 'primary') : ''}
 <p><b>iPhone or iPad</b><br>In Chrome, tap Share to the right of the address bar. In Safari, use Share from the toolbar or menu. Choose Add to Home Screen, enable Open as Web App if offered, then tap Add. Open the new icon and check your city before setting alerts.</p>
 <p><b>Android</b><br>Open in Chrome, tap the three-dot menu, then Add to Home screen and Install.</p>
 <small id="offlineStatus">Checking offline files…</small>
 <small>Open from the home screen online once before traveling. Calendar alerts are configured separately.</small>
 ${btn('reminders', icon('bell') + t.reminders, 'chip')}</div>`,
  )
  const out = $('#offlineStatus')
  if (location.protocol === 'file:') {
    out.textContent = 'Local copy · all included languages are available.'
    return
  }
  if (!window.caches) {
    out.textContent = 'Offline storage is unavailable in this browser.'
    return
  }
  const lang = readingLang()
  Promise.all(
    [
      'index.html',
      'daily.js',
      'data/cities.js',
      'data/quran.js',
      ...(lang === 'ar' ? [] : ['data/' + lang + '.js']),
    ].map((k) => caches.match(k, { cacheName: 'sakinah-static-v4' })),
  )
    .then((a) => {
      out.textContent = a.every(Boolean)
        ? 'Offline files ready for this device and reading language.'
        : 'Keep this tab online while the app saves offline files, then check again.'
    })
    .catch(() => (out.textContent = 'Unable to confirm offline availability.'))
}
async function installNow() {
  if (!installEvent) return installHelp()
  const prompt = installEvent
  installEvent = null
  await prompt.prompt()
  await prompt.userChoice
  modal.close()
}
function leadTime(name) {
  return st.leads?.[name] ?? st.early ?? 0
}
function personalAlerts() {
  const selectList = {
    0: 'At start',
    5: '5 min before',
    10: '10 min before',
    15: '15 min before',
    20: '20 min before',
    30: '30 min before',
    45: '45 min before',
    60: '1 hour before',
  }
  return `<div id="bellList">${S.prayers.map((k) => `<div class="line row"><label class="flex"><input type="checkbox" value="${k}" ${st.bells.includes(k) ? 'checked' : ''}>${t[k]}</label><select id="lead-${k}" aria-label="${t[k]} reminder">${options(selectList, leadTime(k))}</select></div>`).join('')}</div>
 <label class="flex"><input id="skipFri" type="checkbox" ${st.skipFri ? 'checked' : ''}>Skip the Friday Dhuhr alert</label>
 <small>Each alert uses the calculated prayer start. Confirm your mosque’s Friday schedule separately.</small>`
}
function dayPaused(k) {
  return st.paused?.includes(k)
}
function pauseControl(k) {
  return btn('pauseDay', icon(dayPaused(k) ? 'play' : 'pause', 15) + word(dayPaused(k) ? 3 : 2), 'txt')
}
function trackerDay(k) {
  return dayPaused(k) ? '<small>—</small>' : '<small>' + (st.log[k]?.length || 0) + '/5</small>'
}
function devotion(title, arabic, latin, meaning, link, source) {
  return `<details class="duaText"><summary>${title}</summary><p class="ar" lang="ar" dir="rtl">${arabic}</p>
 <p dir="ltr">${latin}</p><p dir="ltr">${meaning}</p>${external(link, source)}</details>`
}
function pilgrimageDuas() {
  return `<details><summary>Talbiyah & duʿas</summary><div class="stack">
 ${devotion('Talbiyah', 'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ', 'Labbayka Allāhumma labbayk. Labbayka lā sharīka laka labbayk. Inna l-ḥamda wa n-niʿmata laka wa l-mulk. Lā sharīka lak.', 'Here I am, O Allah, answering Your call. You have no partner. All praise, blessing and sovereignty belong to You alone.', 'https://sunnah.com/bukhari:1549', 'Bukhari 1549')}
 ${devotion('Tawaf · between the two corners', 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', 'Rabbanā ātinā fi d-dunyā ḥasanatan wa fi l-ākhirati ḥasanatan wa qinā ʿadhāba n-nār.', 'Our Lord, grant us good here and in the hereafter, and protect us from the Fire.', 'https://sunnah.com/abudawud:1892', 'Abu Dawud 1892')}
 <details><summary>Saʿi · approaching Safa</summary><p>Read the opening of ${refLink('2:158')} and begin at Safa. Pause for remembrance and personal duʿa. Follow your guide and avoid blocking others.</p>${external('https://sunnah.com/hisn:236', 'Hisn al-Muslim 236')}</details></div></details>`
}
function iftarDua() {
  return devotion(
    'Duʿa after breaking the fast',
    'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ',
    'Dhahaba ẓ-ẓamaʾu wabtallati l-ʿurūqu wa thabata l-ajru in shāʾ Allāh.',
    'The thirst has passed, the veins are refreshed, and the reward is assured if Allah wills.',
    'https://sunnah.com/abudawud:2357',
    'Abu Dawud 2357',
  )
}
function ramadanExport() {
  const start = monthStart(9)
  const before = +$('#beforeFast').value
  const items = []
  for (let i = 0; i < 30; i++) {
    const k = S.shift(start, i)
    if (datePart(k, 'month') !== 9) break
    const r = S.calc(k, st)
    if (!r.valid) return toast('Check local times before exporting.')
    for (const [name, date, early] of [
      ['Fajr · Suhoor ends', r.times.fajr, before],
      ['Sunset · Check local iftar', r.times.sunset, 0],
    ]) {
      if (+date - early * 60000 > Date.now())
        items.push({ name, date, early, uid: k + (early ? 'dawn' : 'sunset') + '-ramadan' })
    }
  }
  if (!items.length) return toast('There are no future events in this Ramadan.')
  exportEvents(items, 'Ramadan')
}
