'use strict'
// Work in unwrapped angles so crossing north never spins the dial a full turn.
let releaseCompass = () => {}
const wrapAngle = (value) => ((value % 360) + 360) % 360
const turnAngle = (value) => wrapAngle(value + 180) - 180
function qiblaPage() {
  const bearing = S.qibla(st.city)
  const needsPlace = !st.chosen
  main.innerHTML = `<section class="narrow center compassPage"><h1>${t.qibla}</h1>
    <div class="panel stack" id="compassCard">
    <div>${placeBtn()}</div>
    <div class="compassFrame" dir="ltr" aria-hidden="true">
      <div class="dial"><b>N</b><b>E</b><b>S</b><b>W</b>
        <div class="hand" style="transform:rotate(${bearing}deg)"><div class="kaaba"></div></div>
      </div><div class="indexMark"></div>
      <div class="compassStandby" aria-hidden="true">${icon('compass', 54)}</div>
    </div>
    <div><div id="liveBadge" hidden>Live compass</div><h2 id="steer" class="centerTools"></h2><small id="azimuth" dir="ltr"></small></div>
    <p id="sensorInfo" role="status"></p>
    <div id="sensorControl"></div>
    <small>Hold your phone flat and away from magnets. The green ring means you are within 5° of the target according to the sensor.</small>
    <details id="northCheck" hidden><summary>Check against true north</summary>
    <p>Your sensor may use magnetic north. Point the top of your screen along a known true north line, then tap below. This correction lasts for this visit to the compass.</p>
    <button type="button" class="chip" id="calibrate">Set this direction as true north</button>
    <button type="button" class="txt" id="resetNorth" hidden>Reset correction</button></details>
    ${st.city[0] === 'Makkah' ? '<small>Near the Kaaba, use your exact location instead of a city center.</small>' : ''}
    </div></section>`
  const card = $('#compassCard'),
    dial = $('.dial'),
    info = $('#sensorInfo'),
    title = $('#steer'),
    sub = $('#azimuth'),
    control = $('#sensorControl')
  let correction = 0,
    raw = null
  const label = 'Qibla ' + bearing.toFixed(1) + '° true'
  let heading = null,
    timeout,
    active = false,
    valid = true,
    pending = false
  function detach() {
    clearTimeout(timeout)
    window.removeEventListener('deviceorientationabsolute', read)
    window.removeEventListener('deviceorientation', read)
  }
  function stop() {
    active = false
    raw = null
    correction = 0
    $('#northCheck').hidden = true
    $('#resetNorth').hidden = true
    detach()
    $('#liveBadge').hidden = true
    card.classList.remove('following', 'aligned')
    heading = null
    dial.style.transform = ''
    dial.style.opacity = ''
  }
  function unavailable(message, action = 'Allow motion access') {
    stop()
    dial.style.visibility = 'hidden'
    title.textContent = needsPlace ? 'Choose your location' : 'Waiting for compass access'
    sub.textContent = needsPlace ? '' : label
    info.textContent = needsPlace ? 'Choose your city or use GPS to find your Qibla.' : message
    control.innerHTML = needsPlace
      ? btn('location', icon('map-pin') + t.change, 'primary')
      : '<button class="primary" id="followPhone">' + icon('compass') + action + '</button>'
    if (!needsPlace) control.firstElementChild.onclick = () => start(true)
  }
  function waiting(titleText, message) {
    heading = raw = null
    $('#northCheck').hidden = true
    $('#liveBadge').hidden = true
    card.classList.remove('aligned', 'following')
    dial.style.visibility = 'hidden'
    title.textContent = titleText
    sub.textContent = label
    info.textContent = message
  }
  function arm() {
    clearTimeout(timeout)
    // Sensor events can pause when the phone is still. Keep listening for the next one.
    timeout = setTimeout(() => {
      if (!valid || !active || document.hidden) return
      waiting(
        'Waiting for a heading',
        'Keep your phone flat and turn slowly. If nothing moves, reconnect the compass and allow motion access.',
      )
      if (!control.childElementCount) {
        control.innerHTML = '<button id="followPhone" class="primary">Reconnect compass</button>'
        control.firstElementChild.onclick = () => {
          detach()
          active = false
          start(true)
        }
      }
    }, 9000)
  }
  function listen() {
    if (!valid || !active || document.hidden) return
    waiting('Finding north…', 'Hold your phone flat and turn slowly.')
    window.addEventListener('deviceorientationabsolute', read)
    window.addEventListener('deviceorientation', read)
    arm()
  }
  function read(event) {
    if (!active || !valid || document.hidden) return
    const ios = Number.isFinite(event.webkitCompassHeading)
    if (
      !ios &&
      (!(event.absolute || event.type === 'deviceorientationabsolute') || !Number.isFinite(event.alpha))
    )
      return
    const poor =
      ios &&
      (event.webkitCompassAccuracy < 0 ||
        event.webkitCompassAccuracy > 20 ||
        event.webkitCompassHeading < 0)
    const tilted = Math.abs(event.beta || 0) > 40 || Math.abs(event.gamma || 0) > 40
    if (control.childElementCount) control.replaceChildren()
    dial.style.visibility = ''
    card.classList.add('following')
    arm()
    if (poor || tilted) {
      $('#liveBadge').hidden = true
      card.classList.remove('aligned')
      title.textContent = tilted ? 'Hold the phone flat' : 'Weak compass signal'
      info.textContent = tilted
        ? 'Keep the screen facing up.'
        : 'Move away from metal and rotate your phone slowly.'
      sub.textContent = label
      dial.style.opacity = '.35'
      raw = null
      $('#northCheck').hidden = true
      heading = null
      return
    }
    dial.style.opacity = ''
    const angle = screen.orientation?.angle ?? window.orientation ?? 0
    raw = wrapAngle((ios ? event.webkitCompassHeading : 360 - event.alpha) + angle)
    $('#northCheck').hidden = false
    renderHeading()
  }
  $('#calibrate').onclick = () => {
    if (!active || raw === null) return
    correction = turnAngle(-raw)
    $('#resetNorth').hidden = false
    renderHeading()
  }
  $('#resetNorth').onclick = () => {
    correction = 0
    $('#resetNorth').hidden = true
    if (raw !== null) renderHeading()
  }
  function renderHeading() {
    $('#liveBadge').hidden = false
    const sample = wrapAngle(raw + correction)
    dial.style.transition = heading === null ? 'none' : ''
    heading = heading === null ? sample : heading + turnAngle(sample - heading)
    const delta = turnAngle(bearing - heading)
    const aligned = Math.abs(delta) <= 5
    card.classList.toggle('aligned', aligned)
    dial.style.transform = 'rotate(' + -heading + 'deg)'
    title.textContent = aligned
      ? 'Facing Qibla'
      : 'Turn ' + Math.round(Math.abs(delta)) + '° ' + (delta < 0 ? 'left' : 'right')
    sub.textContent =
      'Heading ' + wrapAngle(Math.round(heading)) + '° · ' + label + (correction ? ' · Corrected' : '')
    const tip = aligned
      ? 'Keep the Kaaba marker at the top.'
      : 'Turn until the Kaaba marker reaches the top.'
    if (info.textContent !== tip) info.textContent = tip
  }
  async function start(fromButton = false) {
    if (pending || !valid) return
    if (!window.isSecureContext || !window.DeviceOrientationEvent) {
      unavailable('Open Sakinah on a phone with a compass and motion access.', 'Try again')
      title.textContent = 'Live compass unavailable'
      return
    }
    pending = true
    waiting('Starting live compass…', 'Allow motion access if prompted.')
    try {
      // Called synchronously by the Qibla navigation tap to preserve iOS activation.
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const access = await DeviceOrientationEvent.requestPermission(true)
        if (!valid) return
        if (access !== 'granted') {
          unavailable('Motion access is off. Allow it in your browser and try again.', 'Try again')
          return
        }
      }
      control.replaceChildren()
      active = true
      listen()
    } catch {
      if (!valid) return
      unavailable(
        'Tap below to let the compass follow your phone.',
        fromButton ? 'Try again' : 'Allow motion access',
      )
      // Some browsers can deliver previously granted readings even if a new request needs a tap.
      if (!fromButton) {
        active = true
        listen()
        info.textContent = 'If asked, allow motion access to start the compass.'
      }
    } finally {
      pending = false
    }
  }
  const resume = () => {
    if (!active) return
    detach()
    if (!document.hidden) listen()
  }
  document.addEventListener('visibilitychange', resume)
  releaseCompass = () => {
    releaseCompass = () => {}
    valid = false
    stop()
    document.removeEventListener('visibilitychange', resume)
  }
  if (needsPlace) unavailable()
  else start()
}
