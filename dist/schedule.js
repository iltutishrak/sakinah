/* All day keys are civil dates at the selected place. Instants are UTC. */
const Schedule = (() => {
  const lib = typeof adhan === 'undefined' ? require('./adhan.js') : adhan
  const names = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']
  const prayers = names.filter((k) => k !== 'sunrise')
  const methods = {
    MuslimWorldLeague: 'Muslim World League',
    NorthAmerica: 'ISNA · North America',
    Karachi: 'University of Islamic Sciences, Karachi',
    UmmAlQura: 'Umm al-Qura · Makkah',
    Egyptian: 'Egyptian General Authority',
    Dubai: 'Dubai',
    Kuwait: 'Kuwait',
    Qatar: 'Qatar',
    Singapore: 'Singapore',
    Turkey: 'Turkey · approximation',
    Tehran: 'Tehran',
    MoonsightingCommittee: 'Moonsighting Committee',
  }
  const formatters = new Map()
  function fmt(zone, options, lang = 'en-US') {
    const key = JSON.stringify([zone, options, lang])
    if (!formatters.has(key))
      formatters.set(key, new Intl.DateTimeFormat(lang, { timeZone: zone, ...options }))
    return formatters.get(key)
  }
  function day(date, zone) {
    return fmt(zone, { year: 'numeric', month: '2-digit', day: '2-digit' }, 'sv-SE').format(date)
  }
  const utc = (key) => new Date(key + 'T12:00:00Z')
  const shift = (key, n) => new Date(+utc(key) + 86400000 * n).toISOString().slice(0, 10)
  const hijri = (key, offset = 0, lang = 'en-US') =>
    fmt(
      'UTC',
      { calendar: 'islamic-umalqura', month: 'long', day: 'numeric', year: 'numeric' },
      lang,
    ).format(utc(shift(key, offset)))
  const hijriNumber = (key, part) =>
    +fmt('UTC', { calendar: 'islamic-umalqura', [part]: 'numeric' })
      .formatToParts(utc(key))
      .find((p) => p.type === part).value
  function localMethod(s) {
    if (s.method && s.method !== 'auto') return s.method
    return (
      {
        US: 'NorthAmerica',
        CA: 'NorthAmerica',
        SA: 'UmmAlQura',
        BD: 'Karachi',
        IN: 'Karachi',
        PK: 'Karachi',
        EG: 'Egyptian',
        SG: 'Singapore',
        MY: 'Singapore',
        ID: 'Singapore',
        AE: 'Dubai',
        TR: 'Turkey',
        KW: 'Kuwait',
        QA: 'Qatar',
        IR: 'Tehran',
      }[s.city[1]] || 'MuslimWorldLeague'
    )
  }
  function calc(key, s) {
    const [, cc, lat, lon, zone] = s.city
    const method = localMethod(s)
    const p = lib.CalculationMethod[method]()
    p.madhab =
      lib.Madhab[
        s.asr === 'auto' || !s.asr ? (['PK', 'BD', 'IN', 'TR'].includes(cc) ? 'Hanafi' : 'Shafi') : s.asr
      ]
    p.highLatitudeRule =
      lib.HighLatitudeRule[s.high] ||
      (Math.abs(lat) > 48
        ? lib.HighLatitudeRule.SeventhOfTheNight
        : lib.HighLatitudeRule.MiddleOfTheNight)
    p.polarCircleResolution = lib.PolarCircleResolution[s.polar] || lib.PolarCircleResolution.AqrabBalad
    if (method === 'UmmAlQura' && hijriNumber(shift(key, (s.offset || 0) + 1), 'month') === 9)
      p.ishaInterval = 120
    Object.assign(p.adjustments, s.adjust)
    const coords = new lib.Coordinates(lat, lon)
    const compute = (k) => new lib.PrayerTimes(coords, new Date(k + 'T12:00:00'), p)
    let times = compute(key)
    // The International Date Line and a solar day may differ by a full day.
    if (isFinite(+times.dhuhr)) {
      const actual = day(times.dhuhr, zone)
      if (actual !== key) times = compute(shift(key, actual < key ? 1 : -1))
    }
    const events = names.map((name) => ({ name, date: times[name], key }))
    const valid = events.every((e, i) => Number.isFinite(+e.date) && (!i || e.date > events[i - 1].date))
    return { events, valid, method, times, high: Math.abs(lat) >= 48 }
  }
  function next(now, s) {
    const key = day(now, s.city[4])
    return [-1, 0, 1, 2]
      .map((d) => calc(shift(key, d), s))
      .filter((r) => r.valid)
      .flatMap((r) => r.events)
      .filter((e) => e.name !== 'sunrise' && e.date > now)
      .sort((a, b) => a.date - b.date)[0]
  }
  const qibla = (city) => lib.Qibla(new lib.Coordinates(city[2], city[3]))
  return {
    day,
    shift,
    utc,
    fmt,
    hijri,
    hijriNumber,
    calc,
    next,
    qibla,
    names,
    prayers,
    methods,
    localMethod,
  }
})()
if (typeof module !== 'undefined') module.exports = Schedule
