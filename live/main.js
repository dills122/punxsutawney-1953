import { puss } from './puss.js'
import { Fur } from './fur.js'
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
import { SEASONS, weather, hills, chill, strikes } from './season.js'
import { rainFrom, weekday, easter, hogsize, eve } from './hours.js'
import { Smoke } from './smoke.js'
import { signals, garlands, pigeons, neighbour } from './extras.js'
import { wallAt, adOf } from './wall.js'
import { dayOf, real } from './clock.js'
import { framed } from './view.js'
import { open } from './controls.js'
import { unpack } from './kit/page/opening/shapes.js'
import { names } from './needs.js'
import { q, still, clock, first, time, canvas, files, need, opening, hung } from './start.js'
// whatever is sure to be wanted is asked for at once, long before its turn comes; whoever needs it then finds it here. The big lists of numbers travel squeezed (kit/page/opening/files.js)
const RAW = (f) => files.get(f), J = (f) => files.json(f), BIN = (f) => files.numbers(f)
await hung
try {
  let sky = first.sky; const season = SEASONS[time], name = q.get('plate') ?? time + '-view', rain = time === 'winter' ? null : (h) => weather(time, still && h > STILL - 6 && h < STILL + 44 ? h - STILL : h, sky).rain, gl = new T.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: still, powerPreference: 'high-performance' }); gl.outputColorSpace = T.LinearSRGBColorSpace; gl.toneMapping = T.NoToneMapping; gl.setPixelRatio(1)
  const ad = still ? null : wallAt((first.all ?? clock.all) * 36e5).i, wall = still ? [] : ['wall/mask.json', 'wall/mask.webp', `wall/ad-${adOf(ad - 1)}.webp`, `wall/ad-${adOf(ad)}.webp`], all = names(need), sent = files.ahead([...all.first, ...wall])
  const [plate, place] = await Promise.all([need.plate, need.place].map(J)), stage = new Stage(gl, { ...plate, name, wet: season.wet }, RAW); stage.instant = still; stage.lamplight(place); stage.ahead()
  const [sb, walls] = need.numbers.map(BIN), picture = Promise.all([walls.then(unpack), stage.ready()]); picture.catch(() => {}) // the large files. In the meantime everything else is put together
  const [routes, ways, kerbs, lh, ch, ph, sh, stands = null] = await Promise.all(need.lists.map(J))
  const bodies = new Bodies(stage.G), fur = new Fur(stage.G); let cars = null; if (time === 'winter') bodies.breath = new Breath(stage.G); bodies.height = height; const traffic = new Traffic(), cast = new Cast({ routes, season, grid: lh }), day = new Day(sh, await sb, place.rooms), smoke = new Smoke(stage.G, place.plumes, season.smoke), lamps = [1.15, .9, .5], _ = day.white = season.name === 'Winter', regulars = cast.regulars = new Regulars(cast, Object.assign(ways, rain && { rain }), traffic)
  // a step says how fine and how large to paint (pace.js); the tools, and an address with `fine` in it, choose for themselves
  const touch = matchMedia('(pointer:coarse)').matches, resize = (w, h, step) => { const { fine, k, sun } = q.has('fine') || still ? { fine: +(q.get('fine') ?? 5), k: still ? 1 : Math.min(devicePixelRatio, 1440 / h) } : step; gl.setSize(Math.round(w * k) & ~1, Math.round(h * k) & ~1, false); stage.size(canvas.width, canvas.height, { fine, sun: sun && Math.min(sun, touch ? 2048 : 4096) }) }
  // the light for one moment. Hours are the town's and count on from day to day, so that nothing starts over at midnight. The sun is moved in steps of a few seconds, far too small to see
  rainFrom(rain); if (rain) cast.rain = rain; if (time === 'summer') cast.storm = (h) => weather(time, h, sky).storm
  traffic.people = cast; traffic.parking = cast.parking = new Parking(traffic, cast, place.cars, kerbs, ch); cast.bench = new Bench(cast, ways.bench, (h) => { const w = weather(time, still && h > STILL - 6 && h < STILL + 44 ? h - STILL : h, sky); return Math.max(w.rain, w.snow) }); if (stands) cast.hog = new Days(time === 'winter' ? [new Groundhog(cast, traffic, stands, stage.G), new NewYear(cast, stands.filter((p) => p.eve))] : [new Shelter(cast, stands.filter((p) => p.dry), () => sky), new Watchers(cast, stands, (h) => weather(time, h, sky).rain)])
  // The sun stands where it really stands over the town on that date; for the tools, which only give an hour, on one fixed day of the season
  let gap = 0, gapOf = null; const sunlit = (all) => { const d = dayOf(all); if (d !== gapOf) { gapOf = d; gap = real(d + 12) - (d + 12) * 36e5 } return all * 36e5 + gap }
  let shown = null; const moment = (all) => { if (shown != null && Math.abs(all - shown) < 1e-4) return; shown = all; regulars.read(all); day.early = regulars.lit(); const hour = ((all % 24) + 24) % 24; const ms = all < 1000 ? season.day + (hour < 4 ? hour + 24 : hour) * 36e5 : sunlit(all), D = day.at(ms, hour, weather(time, all, sky), eve(all) != null ? 2 : weekday(hour < 4 ? all - 4 : all) === 6 || hogsize(all) === 1 ? 1 : 0), s = sun(Math.floor(ms / 4000) * 4000); D.thunder = strikes(time, all, sky); const c = Math.cos(s.el * Math.PI / 180); stage.sunDir = [Math.sin(s.az * Math.PI / 180) * c, Math.cos(s.az * Math.PI / 180) * c, Math.sin(s.el * Math.PI / 180)]; stage.moment(D, (all % 1536) * .5); stage.hang(wallAt((all < 1000 ? STILL + all : all) * 36e5)).catch((e) => console.warn(String(e))); stage.lend(...hills(time, all)); cast.chill = time === 'spring' || time === 'autumn' ? chill(all, time) : 0; bodies.easter = easter(all); cast.wet = D.wet; cast.under(D.lamps, D.shops, D.sky.flat().reduce((a, b) => a + b) / 12) }
  // which cars are near enough to need all their detail, and in winter how much snow lies on them: some of what fell before, and what has come down since they were parked
  const across = () => canvas.height / stage.view.h * ASPECT / 2 / stage.P.tan, dressed = (list, hour, D) => { const k = across(); for (const c of list) { const e = stage.eye, far = Math.hypot(c.x - e.x, c.y - e.y, e.z), long = (c.kind === 'truck' ? 7 : 5) * k / far; c.far = c.door?.[0] || c.door?.[1] ? false : c.kind !== 'truck' && long < 210; if (opening?.sparing && !fine && cars && long > 420 && stage.sees([c.x, c.y, 1], .1)) detail().then(() => opening.remember(all.near)); if (time === 'winter') { let fell = 0; if (c.snowed > 0) for (let i = 0; i < 4; i++) fell += D.snow > .01 || c.snowed > .3 ? weather(time, hour - c.snowed * (i + .5) / 4, sky).snow * Math.min(c.snowed, 6) / 4 : 0; c.snowy = Math.min(1, (c.snow ?? .25) + .5 * fell + .15 * D.snow) } } return list }
  // The light that people and cars stand in is the largest part of what has to come, and the picture itself can do without. So it opens without them, and they fade in as soon as they can
  let here = false, due = false, opened = null
  // the finely made cars are more than a third of all there is to fetch. On a phone they come once somebody leans in on a car, and until then the simple ones do
  let fine = null; const detail = () => fine ??= Promise.all(need.near.map((f) => f.endsWith('.json') ? J(f) : BIN(f.slice(0, -3)))).then(([h, b]) => cars.fine(h, b)).catch((e) => { if (still) throw e; console.warn(String(e)); setTimeout(() => { fine = null }, 3e4) })
  const storm = new Storm(stage), banners = new Banners(stage.G, time), rockets = new Fireworks(stage), calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches; let signs, run = 1, clouds = 1 /* they would race over the street when the day runs fast */; function draw(t, view, painted = true, crowd = true, hour = 18.5) { crowd &&= here; moment(hour); stage.hour = hour; cast.rate = traffic.rate = run; cast.hourAt = traffic.hourAt = run > 60 ? () => hour : (u) => hour + (u - t) * run / 3600; stage.look(view); stage.marks.n = 0; stage.inside = null; stage.G.uDrift.value.set(...drifting(hour, stage.D.grey, clouds += ((run > 20 ? 0 : 1) - clouds) * (still ? 1 : .03))); drips(stage, time === 'winter' ? 0 : 1 - .5 * stage.D.wet); stage.glow.lay(stage); bodies.begin(); bodies.folk?.begin(t); bodies.breath?.begin(t, hour, run > 20 || run <= 0); cast.struck = storm.at(time, hour, sky, bodies, { quick: run > 20 || run <= 0, gentle: calm }); rockets.draw(hour, bodies, { wet: stage.D.rain, quick: run > 20 || run <= 0, gentle: calm }); let list = []; const { D } = stage
    if (crowd) { list = traffic.at(t); signals(t, bodies, place.signals, D.dark); garlands(t, bodies, place.garlands, hour, D.dark * Math.min(1, D.shops * 2)); pigeons(t, bodies, hour, Math.max(D.rain, D.snow, D.wet), cast, stage); neighbour(t, bodies, hour, stage); cast.frame(t, bodies, stage); { stage.fade = 1; const at = cat.draw(fur, hour, t, bodies.met); if (at) { regulars.places.cat = [at.x, at.y, at.z + .15, at.z]; if (at.z < .3) stage.shadow(at.x, at.y, at.x, at.y, .26, .26, [.62, .6, .56]) } } if (stage.sign?.at) stage.sign.at.men = regulars.painters.last?.shade
      for (const c of list) { if (c.z > .01 || c.y < -170) continue; const big = c.kind === 'truck', f = [Math.cos(c.d), Math.sin(c.d)], at = (a) => [c.x + f[0] * a, c.y + f[1] * a], off = big ? c.v < .01 : (c.on ?? 1) < .02; stage.fade = c.k ?? 1; stage.shadow(...at(big ? -3 : -1.6), ...at(big ? 1.9 : 1.6), big ? 1.2 : 1.05, big ? 1.2 : 1.05, [.8, .78, .72], 2); if (off) continue; const on = c.on ?? 1; stage.beam(...at(big ? 2.8 : 1.6), ...at(17), .8, 2.7, lamps.map((v) => v * on * D.lamps * (1 + .8 * D.wet))); if (D.wet > .02) stage.beam(...at(-1.9), ...at(-7), .5, .8, [1.5, .1, .05].map((v) => v * on * D.lamps * D.wet)) } stage.fade = 1 }
    const cloths = !crowd ? [] : [...banners.things(hour, t, bodies, stage), ...(cast.hog ? [...cast.hog.things(hour, t, bodies), ...(signs ??= new Signs(stage.G)).things(hour, t, bodies, D, stage)] : [])]; stage.draw(t % 7200, crowd ? [...cloths, bodies.end(), ...fur.end(stage), ...bodies.ghosts(), ...bodies.folk.end(), ...cars.place(dressed([...list, ...cast.bench.things()], hour, D), 1 / across()), smoke.at(hour, D.dark, season.name === 'Winter'), ...(bodies.breath ? [bodies.breath.end()] : [])] : [], painted); if (window.ready && !still) opened ??= performance.now(); if (due) { opening.arrive(canvas); due = false; here = true } return list }
  const [shapes] = await picture; stage.shader = new Shade(gl, shapes, matchMedia('(pointer:coarse)').matches ? 2048 : 4096)
  const setSky = (to) => { sky = to; regulars.cat?.forget(); regulars.forget(); cast.bench.forget(); shown = null }, middle = { cx: ASPECT / 2, cy: .5, h: 1 }; if (still) resize(+(q.get('w') ?? 2560), +(q.get('h') ?? 1440))
  const cat = regulars.cat = puss(() => sky); cast.cat = (h) => { const q = cat.at(h); return q.out || q.z > .3 ? [] : [{ at: { x: q.x, y: q.y } }] }; window.api = { cat, draw: (t, v = {}, p, c, hour) => draw(t, framed({ ...middle, ...v }, canvas.width / canvas.height), p, c, hour), stage, day, cast, regulars, traffic, gl, bodies, rate: (r) => { run = r } }
  const nap = (ms) => new Promise((r) => setTimeout(r, ms)); let page = null; const people = async () => {
    await sent /* what the picture itself needs goes first */; const [cb, pb, ...lb] = await Promise.all(need.people.map(BIN)), parts = lb.map((b) => new Uint16Array(b)); stage.light(parts, lh); cast.lit({ sky: parts[0], lamps: parts[1] }); bodies.folk = new Folk(stage.G, ph, pb); cars = new Cars(stage.G, ch, cb); shown = null; if (still) { await detail(); here = true; return } const near = opening.sparing ? null : detail()
    // while they get ready and walk in, a late picture says nothing about the computer
    page.during((async () => { await stage.warm([stage.mixGrid, ...stage.needs(() => { here = true; try { draw(...page.now().slice(0, 2), true, true, page.now()[2]) } finally { here = false } }), ...Object.values(bodies.folk.pieces).flatMap((p) => [p.mesh, p.mesh.twin])]); if (!window.ready || performance.now() - (opened ?? 1e12) < 250) { here = true; opening.arrive(); return }
      await nap(opened + 1700 - performance.now()); due = true; page.wake(); await nap(2500) })()).catch((e) => { here = true; console.warn(String(e)) }).then(() => near).then(() => nap(3000)).then(() => opening.remember([...all.first, ...wall, ...all.then, ...near ? all.near : []])).catch(() => {}) /* nobody waits for anything now: keep it all for the next visit */ }
  const come = async (wait = 5000) => { try { await people() } catch (e) { if (still) throw e; console.warn(String(e)); await nap(wait); return come(Math.min(12e4, wait * 2)) } }
  if (still) { await come(); window.ready = true } else { page = open({ q, clock, first, season: time, canvas, stage, regulars, cast, resize, setSky, opening, draw: (t, view, all, rate) => { run = rate; return draw(t, view, true, true, all) },
    // everything the first picture is made with, and after that whatever anybody might come by in
    prepare: (t, view, all) => stage.warm(stage.needs(() => draw(t, view, true, true, all))), rest: () => stage.warm() }); come() }
} catch (e) { window.failed = e.stack ?? String(e); throw e }
