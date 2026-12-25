'use strict'
let releaseCompass = () => {}
const wrapAngle = (value) => ((value % 360) + 360) % 360
const turnAngle = (value) => wrapAngle(value + 180) - 180
let motionGranted = false
let northCorrection = 0
let lastCompassReading = null

// Keep angles continuous across north. A quiet band rejects stationary jitter.
// Exponential response uses elapsed time rather than a particular sensor rate.
function compassFilter(paint) {
  let frame,
    heading = null,
    target,
    lastTime
  function animate(now) {
    frame = null
    const gap = target - heading
    const dt = Math.max(1, Math.min(50, now - lastTime))
    lastTime = now
    const tau = 48 + 135 / (1 + (Math.abs(gap) / 6) ** 2)
    if (Math.abs(gap) < 0.12) heading = target
    else {
      heading += gap * (1 - Math.exp(-dt / tau))
      frame = requestAnimationFrame(animate)
    }
    paint(heading, frame == null)
  }
  return {
    reset() {
      if (frame != null) cancelAnimationFrame(frame)
      heading = frame = null
    },
    push(sample) {
      if (heading === null) {
        heading = target = sample
        paint(heading, frame == null)
        return
      }
      const next = heading + turnAngle(sample - heading)
      if (Math.abs(next - target) < 1.25) return
      target = next
      if (frame == null) {
        lastTime = performance.now()
        frame = requestAnimationFrame(animate)
      }
    },
  }
}
function qiblaPage(compact = false) {
  const bearing = S.qibla(st.city)
  const needsPlace = !st.chosen
  const face = `<div class="compassFrame" dir="ltr" aria-hidden="true">
      <div class="dial" style="visibility:hidden"><b>N</b><b>E</b><b>S</b><b>W</b>
        <div class="hand" style="transform:rotate(${bearing}deg)"><div class="kaaba"></div></div>
      </div><div class="indexMark"></div>
      <div class="compassStandby">${icon('compass', compact ? 44 : 54)}</div>
    </div>`
  const readout = `<div class="compassText">
    <div class="compassMeta">${compact ? '<strong>' + t.qibla + '</strong>' : ''}<span id="liveBadge" hidden>Live</span></div>
    <h2 id="steer" dir="auto"></h2>
    <small id="azimuth" dir="ltr"></small>
    <p id="sensorInfo" role="status" dir="auto"></p>
    <div id="sensorControl"></div></div>`
  if (compact) {
    $('#homeQibla').innerHTML = `<div id="compassCard" class="panel compactCompass">
      ${btn('qibla', face, 'expandDial', t.qibla + ' · Expand compass')}
      ${readout}${ib('qibla', 'maximize', 'Expand compass', 'expandCompass')}</div>`
  } else {
    main.innerHTML = `<section class="narrow center compassPage"><h1>${t.qibla}</h1>
      <div class="panel stack" id="compassCard">
      <div>${placeBtn()}</div>${face}${readout}
      <small>Hold your phone flat, away from magnets. The green ring shows when the sensor is within 5° of Qibla.</small>
      <details id="northCheck" hidden><summary>Check against true north</summary>
      <p>Your sensor may use magnetic north. Point the top of your screen along a known true north line, then tap below. This correction lasts until you reload the app.</p>
      <button type="button" class="chip" id="calibrate">Set this direction as true north</button>
      <button type="button" class="txt" id="resetNorth" hidden>Reset correction</button></details>
      ${st.city[0] === 'Makkah' ? '<small>Near the Kaaba, use your exact location instead of a city center.</small>' : ''}
      </div></section>`
  }
  const card = $('#compassCard'),
    dial = $('.dial'),
    letters = dial.querySelectorAll('b'),
    marker = dial.querySelector('.kaaba'),
    badge = $('#liveBadge'),
    info = $('#sensorInfo'),
    title = $('#steer'),
    sub = $('#azimuth'),
    control = $('#sensorControl'),
    check = $('#northCheck'),
    reset = $('#resetNorth')
  const label = 'Qibla ' + bearing.toFixed(1) + '° true'
  let valid = true,
    pending = false,
    timeout,
    raw = null,
    aligned = false,
    lastNumber = null
  let lastIOS = -Infinity,
    live = false
  const filter = compassFilter(paint)
  const write = (element, value) => {
    if (element.textContent !== value) element.textContent = value
  }
  function clearHeading() {
    filter.reset()
    live = aligned = false
    lastNumber = raw = null
    if (check) check.hidden = true
    badge.hidden = true
    card.classList.remove('aligned', 'following')
    dial.style.visibility = 'hidden'
  }
  function status(heading, message, action) {
    clearHeading()
    write(title, heading)
    write(sub, compact || needsPlace ? '' : label)
    write(info, message)
    control.replaceChildren()
    if (action) {
      control.innerHTML =
        '<button type="button" class="primary" id="followPhone">' + action + '</button>'
      control.firstElementChild.onclick = () => start(true)
    }
  }
  function detach() {
    clearTimeout(timeout)
    window.removeEventListener('deviceorientationabsolute', read)
    window.removeEventListener('deviceorientation', read)
  }
  function arm() {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      if (!valid || document.hidden || control.childElementCount) return
      status('Waiting for a heading', 'Hold your phone flat and turn slowly.', 'Try again')
      // Keep listening. A new sample restores the live display without a tap.
    }, 12000)
  }
  function read(event) {
    if (!valid || document.hidden) return
    const ios = Number.isFinite(event.webkitCompassHeading)
    if (ios) lastIOS = performance.now()
    else if (
      !(event.absolute || event.type === 'deviceorientationabsolute') ||
      !Number.isFinite(event.alpha) ||
      performance.now() - lastIOS < 1000
    )
      return
    motionGranted = true
    arm()
    const poor =
      ios &&
      (event.webkitCompassAccuracy < 0 ||
        event.webkitCompassAccuracy > 20 ||
        event.webkitCompassHeading < 0)
    const tiltLimit = title.textContent === 'Hold the phone flat' ? 34 : 40
    const tilted = Math.max(Math.abs(event.beta || 0), Math.abs(event.gamma || 0)) > tiltLimit
    if (poor || tilted) {
      lastCompassReading = null
      const warning = tilted ? 'Hold the phone flat' : 'Weak compass signal'
      if (title.textContent !== warning)
        status(warning, tilted ? 'Keep the screen facing up.' : 'Move away from metal and turn slowly.')
      return
    }
    const angle = screen.orientation?.angle ?? window.orientation ?? 0
    const value = wrapAngle((ios ? event.webkitCompassHeading : 360 - event.alpha) + angle)
    lastCompassReading = { value, time: performance.now() }
    follow(value)
  }
  function follow(value) {
    if (!live) {
      live = true
      control.replaceChildren()
      dial.style.visibility = ''
      card.classList.add('following')
      badge.hidden = false
      if (check) check.hidden = false
    }
    raw = value
    filter.push(wrapAngle(raw + northCorrection))
  }
  if (reset) {
    reset.hidden = !northCorrection
    $('#calibrate').onclick = () => {
      if (raw === null) return
      northCorrection = turnAngle(-raw)
      reset.hidden = false
      filter.reset()
      filter.push(0)
    }
    reset.onclick = () => {
      northCorrection = 0
      reset.hidden = true
      filter.reset()
      if (raw !== null) filter.push(raw)
    }
  }
  function paint(heading, settled) {
    dial.style.transform = 'rotate(' + -heading + 'deg)'
    // Keep the cardinal letters and Kaaba upright while the ring turns.
    for (const letter of letters) letter.style.transform = 'rotate(' + heading + 'deg)'
    marker.style.transform = 'rotate(' + (heading - bearing) + 'deg)'
    const delta = turnAngle(bearing - heading)
    // Require a little extra margin to re-enter the green zone after leaving it.
    aligned = Math.abs(delta) <= (aligned ? 5 : 4)
    card.classList.toggle('aligned', aligned)
    if (settled || lastNumber === null || Math.abs(heading - lastNumber) > 0.8)
      lastNumber = Math.round(heading)
    const turn = Math.round(delta)
    write(
      title,
      aligned ? 'Facing Qibla' : 'Turn ' + Math.abs(turn) + '° ' + (turn < 0 ? 'left' : 'right'),
    )
    write(
      sub,
      compact
        ? ''
        : 'Heading ' + wrapAngle(lastNumber) + '° · ' + label + (northCorrection ? ' · Corrected' : ''),
    )
    write(
      info,
      aligned
        ? 'Keep the marker at the top.'
        : compact
          ? 'Bring the Kaaba to the top.'
          : 'Turn until the Kaaba marker reaches the top.',
    )
  }
  async function start(retry = false) {
    if (pending || !valid || document.hidden) return
    detach()
    if (needsPlace) {
      status('Choose your location', compact ? '' : 'Choose your city or use GPS to find your Qibla.')
      control.innerHTML = btn('location', icon('map-pin') + t.change, 'primary')
      return
    }
    if (!window.isSecureContext || !window.DeviceOrientationEvent) {
      status('Compass unavailable', 'Open Sakinah on a phone with a compass.')
      return
    }
    status('Finding north…', 'Hold your phone flat and turn slowly.')
    window.addEventListener('deviceorientationabsolute', read)
    window.addEventListener('deviceorientation', read)
    arm()
    if (!retry && lastCompassReading && performance.now() - lastCompassReading.time < 650)
      follow(lastCompassReading.value)
    if (typeof DeviceOrientationEvent.requestPermission !== 'function' || (motionGranted && !retry))
      return
    pending = true
    try {
      const access = await DeviceOrientationEvent.requestPermission(true)
      if (!valid || document.hidden || live) return
      motionGranted = access === 'granted'
      if (!motionGranted)
        status('Compass paused', 'Motion access is off. Allow it in your browser.', 'Try again')
      else arm()
    } catch {
      if (!valid || live || document.hidden) return
      // iOS may require an explicit gesture. Existing permission can still deliver samples.
      status(
        'Motion access needed',
        compact ? '' : 'Your iPhone needs permission to read its compass.',
        'Allow motion access',
      )
    } finally {
      pending = false
    }
  }
  const resume = () => {
    lastCompassReading = null
    detach()
    clearHeading()
    if (!document.hidden) start()
  }
  document.addEventListener('visibilitychange', resume)
  releaseCompass = () => {
    releaseCompass = () => {}
    valid = false
    detach()
    clearHeading()
    document.removeEventListener('visibilitychange', resume)
  }
  start()
}
