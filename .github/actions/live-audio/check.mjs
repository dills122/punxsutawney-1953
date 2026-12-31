import { appendFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { chromium } from 'playwright-core'
import { installMeter, measure } from './meter.mjs'

const { PAGE_URL, PROFILE, EXPECTED_REVISION, GITHUB_STEP_SUMMARY } = process.env
const profile = JSON.parse(PROFILE || '{}')
const base = new URL(PAGE_URL)
if (!base.pathname.endsWith('/')) base.pathname += '/'
const url = new URL(profile.view || './', base)
assert(url.href.startsWith(base.href), 'View must be inside the deployed site')
if (process.env.GITHUB_ACTIONS) assert.match(EXPECTED_REVISION, /^[0-9a-f]{40}$/)
const report = ['## Live audio · ' + url.pathname, '', '| Check | Level (dBFS) |', '| --- | ---: |']
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--enable-unsafe-swiftshader'] })
const errors = new Set()
let phase = 'Loading live page'

async function open(query, touch = false) {
  const target = new URL(url)
  target.search = query || ''
  // Pages may report success before the CDN has the current HTML. Only retry
  // publication lag, never a sound failure on the expected revision.
  const deadline = Date.now() + 120000
  for (let attempt = 0; ; attempt++) {
    // Keep the CSS viewport, camera and live simulation. Draw fewer pixels
    // on software WebGL so rendering cannot starve the audio/UI thread.
    const page = await browser.newPage({
      viewport: touch ? { width: 390, height: 844 } : { width: 1120, height: 710 },
      isMobile: touch, hasTouch: true, deviceScaleFactor: 0.25,
    })
    page.setDefaultTimeout(75000)
    const issues = new Set()
    let accepted = false
    page.on('pageerror', err => issues.add(err.message))
    page.on('response', r => {
      if (r.status() >= 400 && new URL(r.url()).origin === url.origin)
        issues.add(r.status() + ' ' + new URL(r.url()).pathname)
    })
    page.on('requestfailed', r => {
      const reason = r.failure()?.errorText
      if (!reason?.includes('ABORTED') && new URL(r.url()).origin === url.origin)
        issues.add(reason + ' ' + new URL(r.url()).pathname)
    })
    page.on('close', () => { if (accepted) for (const msg of issues) errors.add(msg) })
    await page.addInitScript(installMeter)
    // Render the real-clock touch check normally. In the extra mixer
    // tabs on software WebGL hosts, omit only the GPU draws. Keep the
    // scene loop, real clock, controls and Web Audio running unmodified.
    if (!touch && process.env.GITHUB_ACTIONS) await page.addInitScript(() => {
      if (!window.WebGL2RenderingContext) return
      const gl = WebGL2RenderingContext.prototype
      for (const method of ['drawArrays', 'drawElements', 'drawArraysInstanced',
        'drawElementsInstanced', 'drawRangeElements']) gl[method] = () => {}
    })
    if (EXPECTED_REVISION) target.searchParams.set('lpCheck', EXPECTED_REVISION + '-' + attempt)
    const response = await page.goto(target.href, { waitUntil: 'domcontentloaded', timeout: 90000 })
    const revision = await page.evaluate(() => document.querySelector('meta[name="painting-revision"]')?.content)
    if (response.ok() && (!EXPECTED_REVISION || revision === EXPECTED_REVISION)) {
      accepted = true
      await page.waitForFunction(() => document.querySelector('#speaker:enabled') &&
        (window.ready || document.body.classList.contains('ready') || (performance.now() > 9000 && !document.querySelector('#load:not([hidden])'))),
        null, { timeout: 80000 })
      console.log('Loaded', target.pathname, await page.evaluate(() => [innerWidth, devicePixelRatio, document.querySelector('canvas')?.width]))
      return page
    }
    await page.close()
    const msg = 'HTTP ' + response.status() + ', revision ' + (revision || 'missing')
    if (!EXPECTED_REVISION || Date.now() >= deadline) throw Error(msg + ', expected ' + EXPECTED_REVISION)
    console.log('Waiting for Pages. ' + msg)
    await new Promise(resolve => setTimeout(resolve, 10000))
  }
}

async function listen(page, label, floor, settle, attempts, cue) {
  phase = label
  const level = await measure(page, label, floor, settle, attempts, cue)
  console.log(label, level, 'dBFS')
  report.push('| ' + label + ' | ' + level + ' |')
}

// Keyboard focus keeps the controls visible as the renderer catches up.
// Use trusted browser input. Never invoke the audio engine directly.
async function click(page, selector, touch = false) {
  if (touch) {
    const control = page.locator(selector)
    await page.keyboard.press('Tab')
    const point = await control.evaluate(el => {
      el.focus()
      window.liveTap = false
      el.addEventListener('click', () => { window.liveTap = true }, { once: true, capture: true })
      const r = el.getBoundingClientRect()
      const x = r.left + r.width / 2, y = r.top + r.height / 2
      return { x, y, visible: el.contains(document.elementFromPoint(x, y)) }
    })
    if (point.visible) {
      await page.touchscreen.tap(point.x, point.y)
      await page.waitForTimeout(800)
      if (await page.evaluate(() => window.liveTap)) return 'touch'
    }
    // A missed tap on slow software rendering must be visible in the report.
    console.log('::warning title=Mobile speaker::Tap missed the overlay. Checking playback with the keyboard.')
    await control.press('Enter')
    return 'keyboard'
  }
  // The live clock has already tested actual user activation. Drive the
  // published controls directly in the isolated mixer and scene tests.
  await page.evaluate(selector => {
    const el = document.querySelector(selector)
    if (!el || el.disabled) throw Error('Unavailable control ' + selector)
    el.click()
  }, selector)
}

async function speaker(page, touch = false) {
  phase = 'Starting sound from the muted overlay'
  assert.equal(await page.evaluate(() => document.querySelector('#speaker').getAttribute('aria-pressed')), 'false', 'Page did not start muted')
  const method = await click(page, '#speaker', touch)
  await page.waitForFunction(() => document.querySelector('#speaker')?.getAttribute('aria-pressed') === 'true',
    null, { polling: 200 })
  return method
}

async function mix(page, values) {
  await page.evaluate(values => {
    for (const [id, value] of Object.entries(values)) {
      const el = document.getElementById(id)
      el.value = value
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }, values)
}

async function scene(page, label) {
  phase = 'Listen at ' + label
  await page.evaluate(label => {
    const menu = document.querySelector('#hearAt, #listenAt')
    const option = [...menu.options].find(o => o.textContent.toLowerCase().includes(label))
    if (!option) throw Error('Missing preset ' + label)
    menu.value = option.value
    menu.dispatchEvent(new Event('change', { bubbles: true }))
  }, label)
}

async function channels(page) {
  phase = 'Reading mixer controls'
  const controls = await page.locator('.lp-mix input[type=range]').evaluateAll(inputs =>
    inputs.map(el => ({ id: el.id, label: el.getAttribute('aria-label'), level: el.valueAsNumber })))
  const levels = controls.filter(c => !c.label.includes('relative'))
  const music = levels.find(c => c.label === 'Music volume')
  const street = levels.find(c => /^(Street|City) volume$/.test(c.label))
  assert(street, 'Missing Street or City slider')
  if (!profile.effectsOnly) assert(music, 'Missing Music slider')
  if (profile.extra) assert(levels.some(c => c.id === profile.extra), 'Missing ' + profile.extra + ' slider')
  const muted = Object.fromEntries(levels.map(c => [c.id, 0]))
  const defaults = Object.fromEntries(levels.map(c => [c.id, c.level]))
  assert(levels.every(c => c.level > 0), 'Unexpected silent default')
  await mix(page, muted)
  await listen(page, 'All faders down', null, 3000)
  for (const c of levels) {
    await mix(page, { ...muted, [c.id]: c.level })
    await listen(page, c.id + ' alone at ' + c.level + '%', c === music ? -56 : -78)
    if (c === music) {
      phase = 'Next track'
      const title = '.lp-mix .row span'
      const old = await page.locator(title).textContent()
      await click(page, '.lp-adjust')
      // Next is intentionally ignored during a pending score transition.
      // Allow that transition to finish, then require a different title.
      for (let n = 0; n < 2; n++) {
        await click(page, '.lp-mix .row button')
        try {
          await page.waitForFunction(([title, old]) => {
            const next = document.querySelector(title).textContent
            return next && next !== old && !/loading|tuning|sound off/i.test(next)
          }, [title, old], { polling: 250, timeout: 12000 })
          break
        } catch (error) {
          if (n || error.name !== 'TimeoutError') throw error
        }
      }
      await listen(page, 'Next track alone', -56, 4500)
      await page.keyboard.press('Escape')
    }
  }
  await mix(page, defaults)
  await click(page, '#speaker')
  await page.waitForSelector('#speaker[aria-pressed="false"]')
  await listen(page, 'Mute', null)
  await speaker(page)
  await listen(page, 'Resume', -75)
  return { controls, muted, street }
}

// Optional contract for paintings with the SDK activity and camera diagnostics.
async function dynamics(page, { controls, muted, street }) {
  phase = 'Daytime street activity'
  const status = () => page.evaluate(() => {
    const data = window.tuned?.ears?.playing?.status ?? window.soundStatus?.()?.sound
    const { walkers, diners, movingCars, crowd, traffic } = data.activity
    return { people: Math.round(walkers + diners), movingCars, crowd, traffic, zoom: data.zoom }
  })
  const day = await status()
  console.log('Day', day)
  const trims = controls.filter(c => c.label.includes('relative'))
  for (const key of ['Voices', 'Cars']) {
    const trim = trims.find(c => c.label.startsWith(key))
    assert(trim, 'Missing ' + key + ' slider')
    await mix(page, { ...muted, [street.id]: street.level,
      ...Object.fromEntries(trims.map(c => [c.id, c === trim ? c.level : 0])) })
    // Some views have individual passes with long silences in between.
    // Start the meter before the scheduled pass so the onset is captured.
    const cue = key === 'Cars' && profile.vehicle ? () => scene(page, profile.vehicle) : undefined
    await listen(page, key + ' with other balance controls down', -78, 3000, key === 'Cars' ? 32 : 15, cue)
  }
  await mix(page, Object.fromEntries(controls.map(c => [c.id, c.level])))
  phase = 'Zoom and camera focus'
  for (let i = 0; i < 4; i++) {
    await click(page, 'button[aria-label="Zoom in"]')
    await page.waitForTimeout(250)
  }
  await page.waitForTimeout(1700)
  const near = await status()
  await click(page, '#focusSound')
  await page.waitForTimeout(1400)
  const fixed = await status()
  assert(near.zoom > fixed.zoom, 'Camera focus did not change the audio perspective')
  await scene(page, profile.quiet)
  // The preset takes effect on simulation frames, which may be slow on CI.
  // A single pedestrian leaving a busy street does not prove the transition.
  const until = Date.now() + 60000
  let quiet
  do {
    await page.waitForTimeout(quiet ? 1000 : 4200)
    quiet = await status()
  } while (quiet.people > day.people / 2 && Date.now() < until)
  console.log('After hours', quiet)
  assert(day.people > 0 && quiet.people <= day.people / 2, 'Expected at least half the daytime crowd to leave after hours')
  for (const sample of [day, quiet]) {
    assert(Number.isFinite(sample.crowd) && Number.isFinite(sample.traffic), 'Missing mix activity')
    if (!sample.people) assert.equal(sample.crowd, 0, 'Crowd on an empty street')
    if (!sample.movingCars) assert.equal(sample.traffic, 0, 'Traffic without moving cars')
  }
  report.push('| Camera focus and activity | ' + day.people + ' people → ' + quiet.people + ' |')
}

async function run() {
  const live = await open('', true)
  const method = await speaker(live, true)
  if (!profile.effectsOnly) await listen(live, 'Live clock via ' + method, -67, 3200)
  await live.close()

  phase = 'Loading daytime scene'
  const page = await open(profile.day)
  await speaker(page)
  if (profile.preset) await scene(page, profile.preset)
  await listen(page, 'Default mix', -74, 3200)
  const { controls, muted, street } = await channels(page)
  if (profile.quiet) await dynamics(page, { controls, muted, street })
  if (profile.weather) {
    let wet = page
    if (profile.weather.startsWith('?')) {
      await page.close()
      phase = 'Loading weather scene'
      wet = await open(profile.weather)
      await speaker(wet)
    } else await scene(page, profile.weather)
    const trims = controls.filter(c => c.label.includes('relative'))
    const weather = trims.find(c => c.label.startsWith('Weather'))
    assert(weather && trims.length >= 3, 'Missing weather or street balance controls')
    await mix(wet, { ...muted, [street.id]: street.level,
      ...Object.fromEntries(trims.map(c => [c.id, c === weather ? c.level : 0])) })
    await listen(wet, 'Weather with music, voices and cars down', -76, 4000)
    await wet.close()
  } else await page.close()
  phase = 'Checking page errors and failed requests'
  if (errors.size) throw Error([...errors].join(', '))
}

try {
  await run()
  report.push('', 'Passed · ' + (EXPECTED_REVISION || 'local run'))
} catch (err) {
  const detail = (phase + ' — ' + err.message).replace(/[\r\n]+/g, ' ').slice(0, 650)
  report.push('', '**Failed** · ' + phase + '. See the check log.')
  console.error('::error title=Live audio::' + detail.replaceAll('%', '%25'))
  process.exitCode = 1
} finally {
  await browser.close()
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, report.join('\n') + '\n')
}
