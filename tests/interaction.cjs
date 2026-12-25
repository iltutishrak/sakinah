const { chromium, firefox, webkit } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = process.env.WEBKIT
    ? await webkit.launch()
    : process.env.FIREFOX
      ? await firefox.launch()
      : await chromium.launch({ channel: 'chrome' })
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } }),
      errors = []
    p.on('pageerror', (e) => errors.push(e))
    p.setDefaultTimeout(6000)
    const url = process.argv[2] || 'http://127.0.0.1:8654/'
    // The push worker accepts only production origins. Local runs simulate the key response.
    if (['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) {
      await p.addInitScript(() => {
        const fetchURL = window.fetch.bind(window)
        window.fetch = (url, init) =>
          url === 'https://sakinah-prayers.sakinah-prayer-delivery.workers.dev/key'
            ? Promise.resolve(new Response(JSON.stringify({ key: 'B' + 'A'.repeat(86) })))
            : fetchURL(url, init)
      })
    }
    await p.goto(url)
    assert(await p.isVisible('#homeQibla .compassFrame'))
    await p.click('.expandDial')
    assert.match(await p.innerText('#steer'), /Choose/)
    await p.click('#sensorControl button')
    await p.fill('#find', 'Dhaka')
    await p.evaluate(() => {
      Object.defineProperty(window, 'DeviceOrientationEvent', {
        value: { requestPermission: async () => 'denied' },
        configurable: true,
      })
    })
    await p.locator('.place').first().click()
    const bearing = await p.evaluate(() => S.qibla(st.city))
    assert.match(await p.innerText('#sensorInfo'), /access is off/)
    await p.evaluate(() => (DeviceOrientationEvent.requestPermission = async () => 'granted'))
    await p.click('#followPhone')
    const emit = (h, extra = {}) =>
      p.evaluate(
        ({ h, extra }) =>
          window.dispatchEvent(
            Object.assign(new Event('deviceorientation'), {
              webkitCompassHeading: h,
              webkitCompassAccuracy: 5,
              beta: 0,
              ...extra,
            }),
          ),
        { h, extra },
      )
    assert(!(await p.isVisible('#liveBadge')))
    await emit(359)
    assert(await p.isVisible('#liveBadge'))
    await emit(1)
    await p.waitForFunction(() => document.querySelector('.dial').style.transform.includes('-361deg'))
    const waitTurn = (text) =>
      p.waitForFunction(
        (expected) => document.querySelector('#steer').textContent.includes(expected),
        text,
      )
    assert.match(await p.innerText('#steer'), /left/)
    await emit(bearing)
    await waitTurn('Facing')
    assert.match(await p.innerText('#steer'), /Facing/)
    await emit(bearing + 50)
    await waitTurn('50° left')
    assert.match(await p.innerText('#steer'), /50° left/)
    await emit(12)
    await p.click('#northCheck summary')
    await p.click('#calibrate')
    await emit(bearing + 12)
    await waitTurn('Facing')
    assert.match(await p.innerText('#steer'), /Facing/)
    await p.click('#resetNorth')
    assert.match(await p.innerText('#steer'), /12° left/)
    await p.click('#northCheck summary')
    await emit(180, { beta: 60 })
    assert.match(await p.innerText('#steer'), /flat/)
    await emit(bearing - 40)
    assert.match(await p.innerText('#steer'), /40° right/)
    await emit(bearing, { webkitCompassAccuracy: -1 })
    assert.match(await p.innerText('#steer'), /Weak/)
    await emit(bearing)
    await waitTurn('Facing')
    assert.match(await p.innerText('#steer'), /Facing/)
    if (process.env.SCREENSHOTS)
      await p.screenshot({ path: process.env.SCREENSHOTS + '/live-qibla.png' })
    await p.click('nav [data-act=today]')
    await emit(90)
    assert(await p.isVisible('#homeQibla #liveBadge'))
    assert.equal(await p.locator('#followPhone').count(), 0)
    const angle = () =>
      p.evaluate(() => wrapAngle(-parseFloat(document.querySelector('.dial').style.transform.slice(7))))
    const waitAngle = (value) =>
      p.waitForFunction(
        (v) => wrapAngle(-parseFloat(document.querySelector('.dial').style.transform.slice(7))) === v,
        value,
      )
    await waitAngle(90)
    for (const jitter of [0.1, -0.7, 0.8, -1, 0.3, 1.1, -0.8]) await emit(90 + jitter)
    await p.waitForTimeout(100)
    assert.equal(await angle(), 90)
    await emit(170)
    await p.waitForFunction(
      () => wrapAngle(-parseFloat(document.querySelector('.dial').style.transform.slice(7))) > 90,
    )
    assert((await angle()) < 170)
    await waitAngle(170)
    if (process.env.SCREENSHOTS) {
      await p.screenshot({ path: process.env.SCREENSHOTS + '/today-live.png' })
      await p.setViewportSize({ width: 1366, height: 860 })
      await p.screenshot({ path: process.env.SCREENSHOTS + '/today-wide.png' })
      await p.setViewportSize({ width: 390, height: 844 })
    }
    await emit(170)
    await p.click('.expandDial')
    assert(await p.isVisible('.compassPage #liveBadge'))
    assert.equal(await p.locator('#followPhone').count(), 0)
    await emit(bearing)
    await waitTurn('Facing')
    assert.match(await p.innerText('#steer'), /Facing/)
    await p.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      document.dispatchEvent(new Event('visibilitychange'))
      Object.defineProperty(document, 'hidden', { configurable: true, value: false })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    assert.match(await p.innerText('#steer'), /Finding/)
    await emit(bearing + 45)
    assert.match(await p.innerText('#steer'), /45° left/)
    await p.click('nav [data-act=today]')
    await p.evaluate(() => delete DeviceOrientationEvent.requestPermission)
    await p.click('nav [data-act=qibla]')
    await p.evaluate(
      (bearing) =>
        window.dispatchEvent(
          Object.assign(new Event('deviceorientationabsolute'), {
            alpha: 360 - bearing,
            absolute: true,
          }),
        ),
      bearing,
    )
    await waitTurn('Facing')
    assert.match(await p.innerText('#steer'), /Facing/)
    await p.click('nav [data-act=today]')
    await emit(0)
    await p.click('.glass')
    if (process.env.SCREENSHOTS) await p.screenshot({ path: process.env.SCREENSHOTS + '/live-bell.png' })
    const queue = await p.evaluate(() => prayerQueue())
    assert(queue.length > 1800)
    assert.deepEqual(
      queue.slice(-5).map((e) => e[1]),
      [0, 1, 2, 3, 4],
    )
    assert(queue.every((v, i) => !i || v[0] > queue[i - 1][0]))
    if (await p.locator('[data-act=openAlerts]').count()) {
      await p.click('[data-act=openAlerts]')
      await p.evaluate(() => {
        const original = S.next
        S.next = () => ({ name: 'asr', date: new Date(Date.now() + 100) })
        scheduleBanner()
        S.next = original
      })
      await p.waitForSelector('.prayerBanner')
      assert.match(await p.innerText('.prayerBanner'), /Asr/)
      await p.click('.prayerBanner')
      await p.click('[data-act=openAlerts]')
      assert.equal(await p.evaluate(() => st.foreground), false)
    }
    await p.addInitScript(() => {
      Object.defineProperty(window, 'DeviceOrientationEvent', {
        configurable: true,
        value: { requestPermission: async () => 'granted' },
      })
    })
    await p.reload()
    await emit(80)
    assert(await p.isVisible('#homeQibla #liveBadge'))
    assert.equal(await p.locator('#followPhone').count(), 0)
    await p.click('nav [data-act=more]')
    await emit(150)
    assert.equal(await p.locator('.dial').count(), 0)
    assert.deepEqual(errors, [])
    console.log(
      'Permission, iOS and absolute headings, wraparound, tilt, accuracy, turn, alignment and teardown passed',
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
