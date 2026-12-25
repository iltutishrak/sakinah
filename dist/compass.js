'use strict'
// Work in unwrapped angles so crossing north never spins the dial a full turn.
let releaseCompass = () => {}
let compassAllowed = false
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
    </div>
    <div><h2 id="steer" class="centerTools"></h2><small id="azimuth" dir="ltr"></small></div>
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
  function stop() {
    active = false
    raw = null
    correction = 0
    $('#northCheck').hidden = true
    $('#resetNorth').hidden = true
    clearTimeout(timeout)
    window.removeEventListener('deviceorientationabsolute', read)
    window.removeEventListener('deviceorientation', read)
    card.classList.remove('following', 'aligned')
    heading = null
    dial.style.transform = ''
    dial.style.opacity = ''
  }
  function manual(message = '') {
    stop()
    title.textContent = needsPlace ? 'Choose your location' : bearing.toFixed(1) + '° from true north'
    sub.textContent = needsPlace ? 'Using Makkah as a preview' : 'North up · Manual compass'
    info.textContent = needsPlace
      ? 'Choose your city or use GPS to find your Qibla.'
      : message + 'Align N with true north, then face the Kaaba marker.'
    control.innerHTML = needsPlace
      ? btn('location', icon('map-pin') + t.change, 'primary')
      : '<button class="primary" id="followPhone">' +
        icon('compass') +
        (message ? 'Try compass again' : 'Use live compass') +
        '</button>'
    if (!needsPlace) control.firstElementChild.onclick = start
  }
  function arm() {
    clearTimeout(timeout)
    timeout = setTimeout(() => manual('No reliable compass signal. Check motion access. '), 7500)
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
    if (poor || tilted) {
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
    arm()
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
      label + ' · Heading ' + wrapAngle(Math.round(heading)) + '°' + (correction ? ' · Corrected' : '')
    const tip = aligned
      ? 'Keep the Kaaba marker at the top.'
      : 'Turn until the Kaaba marker reaches the top.'
    if (info.textContent !== tip) info.textContent = tip
  }
  async function start() {
    if (pending || active || !valid) return
    if (!window.isSecureContext || !window.DeviceOrientationEvent)
      return manual('Live compass unavailable here. ')
    pending = true
    try {
      if (
        typeof DeviceOrientationEvent.requestPermission === 'function' &&
        (await DeviceOrientationEvent.requestPermission(true)) !== 'granted'
      )
        throw Error()
      if (!valid) return
      compassAllowed = true
      active = true
      title.textContent = 'Finding north…'
      sub.textContent = label
      info.textContent = 'Hold your phone flat and turn slowly.'
      control.innerHTML = '<button class="chip">Stop live compass</button>'
      control.firstElementChild.onclick = () => {
        compassAllowed = false
        manual()
      }
      card.classList.add('following')
      window.addEventListener('deviceorientationabsolute', read)
      window.addEventListener('deviceorientation', read)
      arm()
    } catch {
      if (valid) manual('Motion access is off. Allow it in your browser and retry. ')
    } finally {
      pending = false
    }
  }
  const resume = () => {
    if (active) {
      clearTimeout(timeout)
      if (!document.hidden) {
        heading = raw = null
        $('#northCheck').hidden = true
        arm()
        title.textContent = 'Finding north…'
        card.classList.remove('aligned')
      }
    }
  }
  document.addEventListener('visibilitychange', resume)
  releaseCompass = () => {
    valid = false
    stop()
    document.removeEventListener('visibilitychange', resume)
  }
  manual()
  if (!needsPlace && compassAllowed) start()
}
