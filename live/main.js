import * as T from 'three'
import { Stage, ASPECT } from './stage.js'
import { Bodies, Cars } from './figures.js'
import { Folk } from './folk.js'
import { height } from './spots.js'
import { Cast } from './cast.js'
import { Traffic } from './traffic.js'
import { Bench } from './bench.js'
import { Groundhog } from './hog.js'
import { NewYear } from './newyear.js'
import { Shelter } from './shelter.js'
import { Watchers } from './watchers.js'
import { Days } from './days.js'
import { Storm } from './storm.js'
import { Banners } from './banners.js'
import { Fireworks } from './fireworks.js'
import { Breath } from './breath.js'
import { Signs } from './signs.js'
import { drifting, drips } from './street.js'
import { Parking } from './parking.js'
import { Day, sun } from './day.js'
import { Shade } from './shade.js'
import { Regulars, STILL } from './regulars.js'
import { SEASONS, seasonOn, weather, fileOf, hills, chill, strikes } from './season.js'
import { rainFrom, weekday, easter, hogsize, eve } from './hours.js'
import { Smoke } from './smoke.js'
import { signals, garlands, pigeons, neighbour } from './extras.js'
import { wallAt } from './wall.js'
import { Clock, dayOf, real } from './clock.js'
import { framed } from './view.js'
import { open, wanted } from './controls.js'
// what somebody asks for: a note left by the page itself on its way to another season, or the address. No note and a bare address: live
const q = window.asked ?? new URLSearchParams(location.search), clock = new Clock(), $ = (s) => document.querySelector(s), J = (f) => fetch('data/' + f).then((r) => r.json()), RAW = (f) => fetch('data/' + f).then((r) => { if (!r.ok) throw new Error(f + ' is missing'); return r.arrayBuffer() })
// the big lists of numbers travel squeezed; an old browser that cannot open them gets the plain ones
const BIN = async (f) => { try { const b = await RAW(f + '.gz'), [x, y] = new Uint8Array(b, 0, 2); return x === 0x1f && y === 0x8b ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b } catch { return RAW(f) } }
try {
  const still = q.has('still'), first = wanted(q, clock.all); let sky = first.sky; const time = still && SEASONS[q.get('season')] ? q.get('season') : seasonOn(first.all ?? clock.all), season = SEASONS[time], own = (f) => fileOf(time, f), name = q.get('plate') ?? time + '-view', rain = time === 'winter' ? null : (h) => weather(time, still && h > STILL - 6 && h < STILL + 44 ? h - STILL : h, sky).rain, canvas = $('canvas'), gl = new T.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: still, powerPreference: 'high-performance' }); gl.outputColorSpace = T.LinearSRGBColorSpace; gl.toneMapping = T.NoToneMapping; gl.setPixelRatio(1)
  const [stands, plate, routes, ways, kerbs, place, lh, ch, cb, ph, pb, sh, sb, tv, ti, ...lb] = await Promise.all([time === 'winter' || time === 'summer' ? J('stands.json') : null, J(name + '/plate.json'), J('routes.json'), J('ways.json'), J('kerbs.json'), J(own('place.json')), J('light.json'), J('cars-far.json'), BIN('cars-far.bin'), J('people.json'), BIN('people.bin'), J('sky.json'), BIN('sky.bin'), ...['shade-v.bin', 'shade-i.bin', ...['a', 'b', 's0', 's1', 's2', 's3', 's4', 's5'].map((k) => `light-${k}.bin`)].map((f) => BIN(own(f)))])
  const stage = new Stage(gl, { ...plate, name, wet: season.wet }, 'data/'); stage.instant = still; stage.lamplight(place); await stage.ready(); const parts = lb.map((b) => new Uint16Array(b)); stage.light(parts, lh); stage.shader = new Shade(gl, { v: new Float32Array(tv), i: new Uint32Array(ti) }, matchMedia('(pointer:coarse)').matches ? 2048 : 4096)
  const bodies = new Bodies(stage.G); bodies.folk = new Folk(stage.G, ph, pb); if (time === 'winter') bodies.breath = new Breath(stage.G); bodies.height = height; const cars = new Cars(stage.G, ch, cb), traffic = new Traffic(), cast = new Cast({ routes, season, grid: { ...lh, sky: parts[0], lamps: parts[1] } }), day = new Day(sh, sb, place.rooms), smoke = new Smoke(stage.G, place.plumes, season.smoke), lamps = [1.15, .9, .5], _ = day.white = season.name === 'Winter', regulars = cast.regulars = new Regulars(cast, Object.assign(ways, rain && { rain }), traffic)
  // a step says how fine and how large to paint (pace.js); the tools, and an address with `fine` in it, choose for themselves
  const touch = matchMedia('(pointer:coarse)').matches, resize = (w, h, step) => { const { fine, k, sun } = q.has('fine') || still ? { fine: +(q.get('fine') ?? 5), k: still ? 1 : Math.min(devicePixelRatio, 1440 / h) } : step; gl.setSize(Math.round(w * k) & ~1, Math.round(h * k) & ~1, false); stage.size(canvas.width, canvas.height, { fine, sun: sun && Math.min(sun, touch ? 2048 : 4096) }) }
  // the light for one moment. Hours are the town's and count on from day to day, so that nothing starts over at midnight. The sun is moved in steps of a few seconds, far too small to see
  rainFrom(rain); if (rain) cast.rain = rain; if (time === 'summer') cast.storm = (h) => weather(time, h, sky).storm
  traffic.people = cast; traffic.parking = cast.parking = new Parking(traffic, cast, place.cars, kerbs, ch); cast.bench = new Bench(cast, ways.bench, (h) => { const w = weather(time, still && h > STILL - 6 && h < STILL + 44 ? h - STILL : h, sky); return Math.max(w.rain, w.snow) }); if (stands) cast.hog = new Days(time === 'winter' ? [new Groundhog(cast, traffic, stands, stage.G), new NewYear(cast, stands.filter((p) => p.eve))] : [new Shelter(cast, stands.filter((p) => p.dry), () => sky), new Watchers(cast, stands, (h) => weather(time, h, sky).rain)]); const near = Promise.all([J('cars.json'), BIN('cars.bin')]).then(([h, b]) => cars.fine(h, b)); if (still) await near; else near.catch((e) => console.warn(String(e)))
  // The sun stands where it really stands over the town on that date; for the tools, which only give an hour, on one fixed day of the season
  let gap = 0, gapOf = null; const sunlit = (all) => { const d = dayOf(all); if (d !== gapOf) { gapOf = d; gap = real(d + 12) - (d + 12) * 36e5 } return all * 36e5 + gap }
  let shown = null; const moment = (all) => { if (shown != null && Math.abs(all - shown) < 1e-4) return; shown = all; regulars.read(all); day.early = regulars.lit(); const hour = ((all % 24) + 24) % 24; const ms = all < 1000 ? season.day + (hour < 4 ? hour + 24 : hour) * 36e5 : sunlit(all), D = day.at(ms, hour, weather(time, all, sky), eve(all) != null ? 2 : weekday(hour < 4 ? all - 4 : all) === 6 || hogsize(all) === 1 ? 1 : 0), s = sun(Math.floor(ms / 4000) * 4000); D.thunder = strikes(time, all, sky); const c = Math.cos(s.el * Math.PI / 180); stage.sunDir = [Math.sin(s.az * Math.PI / 180) * c, Math.cos(s.az * Math.PI / 180) * c, Math.sin(s.el * Math.PI / 180)]; stage.moment(D, (all % 1536) * .5); stage.hang(wallAt((all < 1000 ? STILL + all : all) * 36e5)).catch((e) => console.warn(String(e))); stage.lend(...hills(time, all)); cast.chill = time === 'spring' || time === 'autumn' ? chill(all, time) : 0; bodies.easter = easter(all); cast.wet = D.wet; cast.under(D.lamps, D.shops, D.sky.flat().reduce((a, b) => a + b) / 12) }
  // which cars are near enough to need all their detail, and in winter how much snow lies on them: some of what fell before, and what has come down since they were parked
  const across = () => canvas.height / stage.view.h * ASPECT / 2 / stage.P.tan, dressed = (list, hour, D) => { const k = across(); for (const c of list) { const e = stage.eye, far = Math.hypot(c.x - e.x, c.y - e.y, e.z); c.far = c.door?.[0] || c.door?.[1] ? false : c.kind !== 'truck' && 5 * k / far < 210; if (time === 'winter') { let fell = 0; if (c.snowed > 0) for (let i = 0; i < 4; i++) fell += D.snow > .01 || c.snowed > .3 ? weather(time, hour - c.snowed * (i + .5) / 4, sky).snow * Math.min(c.snowed, 6) / 4 : 0; c.snowy = Math.min(1, (c.snow ?? .25) + .5 * fell + .15 * D.snow) } } return list }
  const storm = new Storm(stage), banners = new Banners(stage.G, time), rockets = new Fireworks(stage), calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches; let signs, run = 1, clouds = 1 /* they would race over the street when the day runs fast */; function draw(t, view, painted = true, crowd = true, hour = 18.5) { moment(hour); stage.hour = hour; cast.rate = traffic.rate = run; cast.hourAt = traffic.hourAt = run > 60 ? () => hour : (u) => hour + (u - t) * run / 3600; stage.look(view); stage.marks.n = 0; stage.inside = null; stage.G.uDrift.value.set(...drifting(hour, stage.D.grey, clouds += ((run > 20 ? 0 : 1) - clouds) * (still ? 1 : .03))); drips(stage, time === 'winter' ? 0 : 1 - .5 * stage.D.wet); stage.glow.lay(stage); bodies.begin(); bodies.folk.begin(t); bodies.breath?.begin(t, hour, run > 20 || run <= 0); cast.struck = storm.at(time, hour, sky, bodies, { quick: run > 20 || run <= 0, gentle: calm }); rockets.draw(hour, bodies, { wet: stage.D.rain, quick: run > 20 || run <= 0, gentle: calm }); let list = []; const { D } = stage
    if (crowd) { list = traffic.at(t); signals(t, bodies, place.signals, D.dark); garlands(t, bodies, place.garlands, hour, D.dark * Math.min(1, D.shops * 2)); pigeons(t, bodies, hour, Math.max(D.rain, D.snow, D.wet), cast, stage); neighbour(t, bodies, hour, stage); cast.frame(t, bodies, stage); if (stage.sign?.at) stage.sign.at.men = regulars.painters.last?.shade
      for (const c of list) { if (c.z > .01 || c.y < -170) continue; const big = c.kind === 'truck', f = [Math.cos(c.d), Math.sin(c.d)], at = (a) => [c.x + f[0] * a, c.y + f[1] * a], off = big ? c.v < .01 : (c.on ?? 1) < .02; stage.fade = c.k ?? 1; stage.shadow(...at(big ? -3 : -1.6), ...at(big ? 1.9 : 1.6), big ? 1.2 : 1.05, big ? 1.2 : 1.05, [.8, .78, .72], 2); if (off) continue; const on = c.on ?? 1; stage.beam(...at(big ? 2.8 : 1.6), ...at(17), .8, 2.7, lamps.map((v) => v * on * D.lamps * (1 + .8 * D.wet))); if (D.wet > .02) stage.beam(...at(-1.9), ...at(-7), .5, .8, [1.5, .1, .05].map((v) => v * on * D.lamps * D.wet)) } stage.fade = 1 }
    const cloths = !crowd ? [] : [...banners.things(hour, t, bodies, stage), ...(cast.hog ? [...cast.hog.things(hour, t, bodies), ...(signs ??= new Signs(stage.G)).things(hour, t, bodies, D, stage)] : [])]; stage.draw(t % 7200, crowd ? [...cloths, bodies.end(), ...bodies.ghosts(), ...bodies.folk.end(), ...cars.place(dressed([...list, ...cast.bench.things()], hour, D), 1 / across()), smoke.at(hour, D.dark, season.name === 'Winter'), ...(bodies.breath ? [bodies.breath.end()] : [])] : [], painted); return list }
  const setSky = (to) => { sky = to; regulars.forget(); cast.bench.forget(); shown = null }, middle = { cx: ASPECT / 2, cy: .5, h: 1 }; if (still) resize(+(q.get('w') ?? 2560), +(q.get('h') ?? 1440))
  window.api = { draw: (t, v = {}, p, c, hour) => draw(t, framed({ ...middle, ...v }, canvas.width / canvas.height), p, c, hour), stage, day, cast, regulars, traffic, gl, bodies, rate: (r) => { run = r } }
  if (still) window.ready = true; else open({ q, clock, first, season: time, canvas, stage, regulars, cast, resize, setSky, draw: (t, view, all, rate) => { run = rate; return draw(t, view, true, true, all) },
    // everything the first picture is made with, and after that whatever anybody might come by in
    prepare: (t, view, all) => stage.warm(stage.needs(() => draw(t, view, true, true, all))), rest: async () => { await stage.warm(); await stage.warm(Object.values(bodies.folk.pieces).flatMap((p) => [p.mesh, p.mesh.twin])) } })
} catch (e) { window.failed = e.stack ?? String(e); document.body.classList.add('failed'); throw e }
