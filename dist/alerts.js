'use strict'
// Set only after provisioning the corresponding push/ worker.
const deliveryOrigin = 'https://sakinah-prayers.sakinah-prayer-delivery.workers.dev'
const pushCapable =
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && isSecureContext
const iosBrowser =
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) &&
  !(navigator.standalone || matchMedia('(display-mode: standalone)').matches)
let pendingPush = false,
  refreshTimer,
  pushError = '',
  publicKey,
  registration,
  noticeTimer
const configMark = () =>
  JSON.stringify([st.city, st.method, st.asr, st.high, st.polar, st.offset, st.adjust])
function prayerQueue(days = 365) {
  const now = Date.now(),
    events = [],
    start = today()
  for (let i = -1; i < days; i++) {
    const schedule = S.calc(S.shift(start, i), st)
    if (!schedule.valid) {
      if (i >= 0) throw Error('Some prayer times are unavailable. Check your calculation settings.')
      continue
    }
    for (const { name, date } of schedule.events) {
      const index = S.prayers.indexOf(name)
      if (index !== -1 && +date > now) events.push([+date, index])
    }
  }
  return events.sort((a, b) => a[0] - b[0])
}
function alertsPanel() {
  return (
    '<section class="directAlerts stack"><div class="flex"><span class="tone c0">' +
    icon('bell-ring', 21) +
    '</span><strong>All five daily prayers</strong></div><div id="delivery" class="stack"></div></section>'
  )
}
async function initDelivery() {
  const out = $('#delivery')
  if (!out) return
  if (!st.chosen) {
    out.innerHTML =
      '<small>Set your location first. Makkah is only a preview.</small>' +
      btn('location', t.change, 'primary')
    return
  }
  let note = ''
  if (!deliveryOrigin) note = 'Background notifications aren’t connected yet.'
  else if (iosBrowser)
    note =
      'For lock screen alerts on iOS 16.4+, tap Share → Add to Home Screen in Chrome. Open Sakinah from that icon and tap the bell again.'
  else if (!pushCapable) note = 'This browser does not support background notifications.'
  else if (Notification.permission === 'denied')
    note = 'Allow Sakinah notifications in your device settings, then reopen the app.'
  else if (!st.direct && !publicKey) {
    out.innerHTML = '<small>Checking notification service…</small>'
    try {
      const [reg, response] = await Promise.all([
        readyWorker(),
        fetch(deliveryOrigin + '/key', {
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          signal: AbortSignal.timeout(10000),
        }),
      ])
      const { key } = await response.json()
      if (!response.ok || !/^B[A-Za-z0-9_-]{86}$/.test(key)) throw Error()
      registration = reg
      publicKey = Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
        c.charCodeAt(0),
      )
    } catch {
      note = 'Couldn’t reach the notification service. Reopen the bell to retry.'
    }
    if (!out.isConnected) return
  }
  if (st.direct) {
    const needsUpdate = st.direct.mark !== configMark() || st.direct.until < Date.now()
    out.innerHTML =
      '<strong>' +
      (needsUpdate ? 'Schedule needs updating' : 'Direct notifications on') +
      '</strong><small>At each prayer start · ' +
      esc(st.direct.city) +
      ' · through ' +
      esc(new Date(st.direct.until).toLocaleDateString()) +
      '. Refreshes when you open Sakinah.</small>' +
      (note ? '<small>' + note + '</small>' : '') +
      btn('retryPush', needsUpdate ? 'Update schedule' : 'Test in 30 seconds', 'chip') +
      '<small>To check background delivery, start a test and lock your phone. Allow notifications on the Lock Screen in Settings.</small>' +
      btn('stopPush', 'Turn off notifications', 'txt')
  } else if (note) {
    out.innerHTML =
      '<small>' +
      note +
      '</small><small>Show a banner at each prayer start while Sakinah is open on screen. This stops when you lock your phone or switch apps.</small>' +
      btn(
        'openAlerts',
        st.foreground ? 'Turn off in-app alerts' : 'Enable in-app alerts',
        st.foreground ? 'chip' : 'primary',
      )
  } else {
    out.innerHTML =
      '<small>Get a notification at each prayer start, even with Sakinah closed. Requires internet. Your device shares a push subscription and one year of prayer times with the reminder service. Times can suggest your region. GPS coordinates stay here.</small>' +
      btn('enablePush', 'Enable all five notifications', 'primary') +
      '<small>You’ll get a test alert. Turn off any old calendar alerts to avoid duplicates.</small>'
  }
  if (pushError)
    out.insertAdjacentHTML('beforeend', '<small role="status">' + esc(pushError) + '</small>')
  if (pendingPush) out.querySelectorAll('button').forEach((b) => (b.disabled = true))
}
function readyWorker() {
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise((_, reject) =>
      setTimeout(() => reject(Error('Reopen Sakinah online and try again.')), 10000),
    ),
  ])
}
async function updatePush(action, quiet = false) {
  if (pendingPush || !deliveryOrigin) return
  pendingPush = true
  pushError = ''
  if (modal.open)
    $('#delivery')
      ?.querySelectorAll('button')
      .forEach((b) => (b.disabled = true))
  let sub
  const mark = configMark(),
    city = st.city[0]
  try {
    if (action === 'enable') {
      // Keep subscribe in the tap handler for iOS user activation.
      sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: publicKey,
      })
    } else {
      const reg = await readyWorker()
      sub = await reg.pushManager.getSubscription()
    }
    if (!sub) {
      delete st.direct
      save()
      if (action !== 'disable') throw Error('Subscription expired. Enable notifications again.')
      return
    }
    const events = ['sync', 'enable'].includes(action) ? prayerQueue() : undefined
    let response
    try {
      response = await fetch(deliveryOrigin + '/device', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        body: JSON.stringify({ action, sub, events }),
        signal: AbortSignal.timeout(15000),
      })
    } catch {
      throw Error('Unable to reach the reminder service. Check your connection and retry.')
    }
    if (response.status === 410) {
      delete st.direct
      save()
      await sub.unsubscribe()
      throw Error('Subscription expired. Enable notifications again.')
    }
    if (response.status === 429)
      throw Error('A test may already be pending. Wait one minute and try again.')
    if (!response.ok || !(await response.json()).ok)
      throw Error('The reminder service could not confirm this change. Retry from the bell.')
    if (action === 'disable') {
      delete st.direct
      save()
      await sub.unsubscribe()
    } else if (events) {
      st.direct = { mark, city, until: events.at(-1)[0], updated: Date.now() }
      st.foreground = false
      save()
      scheduleBanner()
    }
    if (action === 'test')
      pushError = 'Test scheduled for 30 seconds from now. Lock your phone to check it.'
    if (!quiet)
      toast(
        action === 'disable'
          ? 'Notifications turned off.'
          : action === 'sync'
            ? 'Schedule updated.'
            : action === 'test'
              ? 'Test scheduled. Lock your phone now.'
              : 'Test sent. Check your notifications.',
      )
  } catch (e) {
    pushError =
      e.name === 'NotAllowedError'
        ? 'Notifications were not allowed. Check your device settings.'
        : e.message
    if (!quiet || st.direct?.mark !== configMark()) toast(pushError)
  } finally {
    pendingPush = false
    if (modal.open && $('#delivery')) initDelivery()
    if (mark !== configMark()) refreshAlerts()
  }
}
function scheduleBanner() {
  clearTimeout(noticeTimer)
  if (page === 'today' && $('.glass'))
    $('.glass').innerHTML = icon(
      st.direct || st.foreground || st.bells.includes(upcoming?.name) ? 'bell-ring' : 'bell',
    )
  if (!st.chosen || !st.foreground || st.direct || document.hidden) return
  const next = S.next(new Date(), st)
  if (!next) return
  noticeTimer = setTimeout(
    () => {
      if (!document.hidden && Date.now() - next.date < 60000) {
        const box = document.createElement('button')
        box.className = 'prayerBanner'
        box.setAttribute('role', 'alert')
        box.textContent = t[next.name] + ' · ' + time(next.date) + ' · ' + st.city[0] + '   ×'
        box.onclick = () => box.remove()
        ;(modal.open ? modal : document.body).append(box)
        setTimeout(() => box.remove(), 45000)
      }
      scheduleBanner()
    },
    Math.max(100, +next.date - Date.now() + 10),
  )
}
function refreshAlerts() {
  scheduleBanner()
  clearTimeout(refreshTimer)
  if (
    st.direct &&
    deliveryOrigin &&
    pushCapable &&
    (st.direct.mark !== configMark() || Date.now() - st.direct.updated > 7 * 86400000)
  ) {
    refreshTimer = setTimeout(() => updatePush('sync', true), 500)
  }
}
document.addEventListener('visibilitychange', refreshAlerts)
window.addEventListener('online', refreshAlerts)
window.addEventListener('pageshow', refreshAlerts)
