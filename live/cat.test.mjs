import test from 'node:test'
import assert from 'node:assert/strict'
import { puss, tell, HOME } from './puss.js'
import { weather, seasonOn } from './season.js'
const day = (s) => Date.parse(s + 'T00:00:00Z') / 864e5, DAYS = ['2026-10-17', '2026-12-19', '2027-02-02', '2027-04-14', '2027-07-10'].map(day)
test('the cat walks, hops and turns, and is never anywhere all at once', () => {
  const cat = puss(() => 'any'); for (const n of DAYS) for (const s of cat.day(n)) if (s.trip) { let was = null; for (let u = -2; u < s.trip.long + 40; u += .05) { const q = cat.at(s.a + u / 3600); if (was) { const v = Math.hypot(q.x - was.x, q.y - was.y, q.z - was.z) / .05, w = Math.abs(Math.atan2(Math.sin(q.d - was.d), Math.cos(q.d - was.d))) * 57.3; assert.ok(v < (q.air || was.air ? 6.5 : .75), `${v.toFixed(2)} m/s on the way to ${s.k}`); assert.ok(w < 20, `turned ${w.toFixed(0)} degrees at once on the way to ${s.k}`) } was = q } } })
test('she is out of sight only inside the store', () => {
  const cat = puss(() => 'any'); for (const n of DAYS) for (let h = 0; h < 24; h += .01) { const q = cat.at(n * 24 + h); if (q.out) assert.ok(Math.hypot(q.x - HOME[0], q.y - HOME[1]) < .01) } })
test('she does not sit in the wet', () => {
  const cat = puss(() => 'any'); let wet = 0, out = 0; for (let n = day('2026-11-01'); n < day('2026-11-01') + 365; n++) for (let h = 9; h < 23; h += .5) { const all = n * 24 + h, q = cat.at(all), w = weather(seasonOn(all), all, 'any'); if (!q.out) out++; if ((w.rain ?? 0) + (w.snow ?? 0) > .3 && !q.out && !q.go) wet++ } assert.ok(wet < 20, `${wet} half hours in the wet`); assert.ok(out > 365 * 7, `only ${Math.round(out / 365 / 2)} hours a day to be seen`) })
test('whoever asks, and in whatever order, she is in the same place', () => {
  const a = puss(() => 'any'), b = puss(() => 'any'), n = DAYS[4]; for (let q = 20; q > 0; q--) b.at((n + q) * 24 + 9); for (let h = 0; h < 48; h += .37) assert.deepEqual(a.at(n * 24 + h), b.at(n * 24 + h)) })
test('the daybook always knows what she is up to, and when she will be back', () => { const cat = puss(() => 'any'); for (const n of DAYS) for (let h = 0; h < 24; h += .21) { const f = tell(cat, n * 24 + h); assert.ok(f.name && f.says && f.near.every(Number.isFinite)); if (cat.at(n * 24 + h).out) assert.ok(f.back > (n * 24 + h) * 36e5) } })
