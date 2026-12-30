import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import './three.mjs'
import { Days } from './days.js'
import { Corner } from './corner.js'
import { activityMix, soundFrame } from './kit/page/sound/adaptive.js'
const read = (path) => readFileSync(new URL(path, import.meta.url))
const hash = (path) => createHash('sha256').update(read(path)).digest('hex')
const at = (md, h) => Date.parse('2026-' + md + 'T00:00:00Z') / 3600000 + h
const defaults = {
  view: { cx: 8 / 9, cy: 0.5, w: 16 / 9, h: 1 },
  place: ([x, y]) => [8 / 9 + x / 65, 0.5 + y / 65],
  D: { lamps: 0, rain: 0, snow: 0 },
  moving: true,
  cars: [],
  people: [],
}
function sample(c, t, data = {}, follow = true) {
  return c.sample({ ...defaults, all: at('07-11', 13) + t / 3600, t, ...data }, follow)
}

test('the sound component and the recordings match the checked-in manifests', () => {
  const lock = JSON.parse(read('./kit/sound.json'))
  assert.equal(lock.commit.length, 40)
  for (const [file, digest] of Object.entries(lock.files)) assert.equal(hash('kit/' + file), digest)
  assert.deepEqual(readdirSync(new URL('./kit/page/sound/', import.meta.url)), ['adaptive.js'])
  const sources = JSON.parse(read('./sounds/Sources.json'))
  assert.equal(Object.keys(sources.samples).length, 19)
  for (const sample of Object.values(sources.samples)) {
    assert.equal(hash('sounds/' + sample.path), sample.sha256)
    for (const id of sample.sources) assert.equal(sources.recordings[id].license, 'CC0 1.0')
  }
})

test('an idling or parked car makes no pass, a closing door and ignition trigger once', () => {
  const c = new Corner('summer')
  function frame(t, v, open, on, parked = false) {
    return sample(c, t, { cars: [{ id: 'A', v, parked, door: [open, 0], on, x: -11, y: 1, d: 0 }] }).scene
  }
  assert.equal(frame(0, 0, 0.6, 0, true).cars.length, 0)
  assert.deepEqual(
    frame(0.15, 0, 0, 0, true).events.map((e) => e.key),
    ['door']
  )
  assert.deepEqual(frame(0.25, 0, 0, 0, true).events, [])
  assert.deepEqual(
    frame(0.4, 0, 0, 0.5).events.map((e) => e.key),
    ['start']
  )
  assert.deepEqual(frame(0.5, 0, 0, 1).events, [])
  const pass = frame(0.62, 6, 0, 1).cars[0]
  assert.equal(pass.eta, 1)
  assert.ok(pass.to > pass.x)
})
test('a real shop crossing rings once, no invented chime on pause or seek', () => {
  const c = new Corner('autumn')
  const visit = (t, away, more = {}) =>
    sample(c, t, { people: [{ id: 'person', x: -5, y: 1, away, v: 1, k: 1 }], ...more })
  assert.equal(visit(0, 1.8).bells.length, 0)
  assert.equal(visit(0.15, 1.28).bells.length, 1)
  assert.equal(visit(0.3, 1.1).bells.length, 0)
  assert.equal(visit(0.4, 1.6, { moving: false }).bells.length, 0)
  assert.equal(visit(0.6, 1).bells.length, 0)
  assert.equal(visit(0.8, 1.7, { all: at('02-02', 7) }).bells.length, 0)
})
test('the clock and calendar select distinct cues, with wet roads after rain', () => {
  const c = new Corner('winter')
  for (const [d, h, mood] of [
    ['02-02', 7.4, 'club'],
    ['04-05', 10.9, 'sunday'],
    ['12-19', 17, 'lights'],
    ['07-11', 2.25, 'night'],
  ]) {
    assert.equal(sample(c, 0, { all: at(d, h) }).scene.mood, mood)
  }
  const wet = sample(c, 0, { D: { rain: 0, wet: 0.84 } }).scene
  assert.equal(wet.rain, 0)
  assert.equal(wet.wet, 0.84)
  assert.equal(sample(c, 0, { D: { rain: 0.86 } }).scene.mood, 'wet')
  assert.equal(sample(c, 0, { D: { snow: 0.86 } }).scene.mood, 'snow')
})
test('fixed and moving viewpoints have the same clock', () => {
  const c = new Corner('winter'),
    o = { view: { cx: 0.599, cy: 0.408, w: 0.5, h: 0.32 } }
  const fixed = sample(c, 0, o, false).scene,
    focus = sample(c, 0.1, o, true).scene
  assert.equal(fixed.zoom, 0)
  assert.equal(fixed.turn, 0)
  assert.ok(focus.zoom > 0.45 && focus.turn < -0.3)
  assert.equal(fixed.mood, focus.mood)
})

const walker = (id, x = 0) => ({ id, x, y: 0, v: 1.2, d: 0, k: 1, away: 6 })
const sedan = (id, x = -11) => ({ id, x, y: 1, d: 0, v: 6, on: 1 })
const close = { cx: 8 / 9, cy: 0.5, w: 0.32, h: 0.18 }

test('even on Groundhog Day three friends make footsteps, never a crowd', () => {
  const c = new Corner('winter')
  const people = [walker('a'), ...['b', 'c'].map((id) => ({ ...walker(id), v: 0, act: { do: 'talk' } }))]
  for (const all of [at('02-02', 7.4), at('04-05', 10.9), at('07-11', 18.4)]) {
    const { scene } = sample(c, 0, { all, people, view: close })
    const mix = activityMix(scene)
    assert.equal(mix.walkers, 3)
    assert.equal(mix.murmur, 0)
    assert.equal(mix.crowd, 0)
    assert.deepEqual(
      scene.events.map((e) => e.key),
      ['crunch']
    )
  }
  const quiet = sample(c, 0, { people: [], all: at('02-02', 7.4) }).scene
  assert.equal(quiet.feet, 0)
  assert.equal(activityMix(quiet).walkers, 0)
})

test('movement, shop fades and the actual viewing window control the sidewalk', () => {
  const c = new Corner('summer')
  const row = Array.from({ length: 12 }, (_, i) => walker(i, 24))
  const data = { people: [walker('near'), ...row], view: close }
  const full = sample(c, 0, data, false).scene
  const crop = sample(c, 0, data).scene
  assert.equal(activityMix(full).walkers, 13)
  assert(activityMix(full).crowd > 0.9)
  assert.equal(activityMix(crop).walkers, 1)
  assert.equal(activityMix(crop).murmur, 0)
  const outside = sample(c, 1, { ...data, people: row }).scene
  assert.equal(outside.feet, 0)
  assert.equal(outside.events.length, 0)
  const moving = (people) => activityMix(sample(c, 0, { people }).scene).walkers
  assert.equal(moving([{ ...walker('shop'), k: 0.5 }]), 0.5)
  assert(moving(row.map((p) => ({ ...p, v: 0 }))) <= 3)
  const many = sample(c, 0, { people: [...row, ...row.map((p) => walker('b' + p.id))] }).scene
  assert.equal(many.profile, 'town')
  assert(many.feet > 8)
  assert(soundFrame(many).feet > soundFrame(full).feet)
  assert(soundFrame(many).feet <= 8)
})

test('only traffic moving in view can build up road sound', () => {
  const c = new Corner('summer')
  const a = sedan('A', -5),
    b = sedan('B', 5)
  const still = [
    { ...sedan('parked'), parked: true },
    { ...sedan('light'), v: 0 },
    { ...sedan('off'), on: 0 },
  ]
  const read = (cars, moving = true) => sample(c, 0, { cars: [...still, ...cars], view: close, moving })
  const solo = read([a, sedan('outside', 27)])
  assert.deepEqual(
    solo.engines.map((e) => e.c.id),
    ['A']
  )
  assert.equal(activityMix(solo.scene).movingCars, 1)
  assert(activityMix(read([a, b]).scene).traffic > activityMix(solo.scene).traffic)
  const red = read([{ ...a, v: 0 }, b])
  assert.deepEqual(
    red.scene.cars.map((m) => m.id),
    ['motor/B']
  )
  assert.deepEqual(
    red.engines.map((e) => e.c.id),
    ['B']
  )
  for (const paused of [read([a], false), read([])]) {
    assert.equal(activityMix(paused.scene).traffic, 0)
    assert.equal(paused.engines.length, 0)
  }
})

test('the offline street and town start at the same 20% gain as the live sliders', async () => {
  const { Sound } = await import('./sound.js')
  const param = () => ({ setTargetAtTime(value) { this.value = value } })
  const node = () => ({ connect() {}, gain: param(), frequency: param(), Q: param(),
    threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() })
  const ctx = { currentTime: 0, createGain: node, createDynamicsCompressor: node,
    createWaveShaper: node, createBiquadFilter: node, createConvolver: node }
  const sound = new Sound(ctx, 'winter')
  assert.equal(sound.master.gain.value, 0)
  for (const key of ['street', 'town']) {
    const initial = sound[key].gain.value
    assert.ok(initial > 0)
    sound.loud(key, 0.2)
    assert.equal(sound[key].gain.value, initial)
    sound.loud(key, 0)
    assert.equal(sound[key].gain.value, 0)
  }
})

test('the town loads the pinned SDK overlay with its own newspaper and mix', () => {
  const lock = JSON.parse(read('./kit/overlay.json'))
  const page = read('./index.html').toString()
  for (const name of ['page/overlay/controls.js', 'page/overlay/controls.css']) {
    assert.equal(hash('kit/' + name), lock.files[name])
    assert.ok(page.includes('kit/' + name))
  }
  assert.equal(page.match(/LivingControls\.mount\(/g)?.length, 1)
  assert.doesNotMatch(page, /<(header|footer)\b/)
  assert.match(page, /id="paper"/)
  assert.match(page, /town:\s*'Town'/)
})

test('the Groundhog Club visit uses the displayed clock and the morning score ends at noon', async () => {
  const { SCENES, sceneAt, phase, CLUB_TIME } = await import('./daybook.js')
  const { timeLabel, yearOf, hourOf } = await import('./clock.js')
  const { shutFor } = await import('./hours.js')
  const visit = sceneAt(SCENES.find(s => s.date === '02-02'), at('12-19', 17))
  assert.equal(timeLabel(visit), '8:08 AM')
  assert.ok(Math.abs(hourOf(visit) - CLUB_TIME) < 1e-7)
  assert.equal(yearOf(visit), 1956)
  assert.equal(shutFor(visit), true)
  assert.match(phase(visit, defaults.D), /Groundhog Club/)
  const c = new Corner('winter')
  const morning = sample(c, 0, { all: visit })
  assert.equal(morning.scene.mood, 'club')
  assert.equal(activityMix(morning.scene).traffic, 0)
  assert.equal(sample(c, 1, { all: at('02-02', 12) }).scene.mood, 'day')
  assert.equal(sample(c, 2, { all: at('02-02', 18) }).scene.mood, 'dusk')
  assert.equal(sample(c, 3, { all: at('02-02', 23) }).scene.mood, 'night')
})

test('spectator chatter follows the faces at the curb without adding phantom walkers', () => {
  const c = new Corner('winter')
  const spectators = Array.from({length: 10}, (_, id) => ({ ...walker(id), v: 0, act: { do: 'street' } }))
  const listen = (n, chatter) => sample(c, 0, {
    all: at('02-02', 8.14), view: close,
    people: spectators.slice(0, n).map(p => ({ ...p, chatter }))
  }).scene
  assert.equal(activityMix(listen(3, 1)).murmur, 0)
  assert.equal(activityMix(listen(10, 0)).murmur, 0)
  assert.equal(activityMix(listen(10, 1)).walkers, 10)
  assert.ok(activityMix(listen(10, 1)).murmur > 0)
  assert.equal(listen(10, 1).events.length, 0)
})

test('the event calendar passes the listening crowd to the procession exactly once', () => {
  const audience = [{ id: 'shopper' }]
  const club = { draw(_bodies, _stage, _t, listeners) { listeners.push({ id: 'press' }) } }
  const days = new Days([club, { draw() {} }])
  days.draw({}, {}, 10, audience)
  assert.deepEqual(audience.map(p => p.id), ['shopper', 'press'])
})
