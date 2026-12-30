// The painted strip above the men's wear shop, and when it is painted over. Four times a year Al and Pete white the old ad out, chalk the next one, and paint it by hand.
// It takes them four dry working days. All of it follows from the date and the town's own weather, so whoever looks finds the wall equally far along. Who stands where up there is in painters.js.
import { EPOCH, DAWN, HOUR, DAY, dayAt, dateOf, holiday } from './book.js'
import { seasonOn, weather } from './season.js'
/** the strip: x at its east end (left in the picture), y of the brick; how long it is, and from where to where it goes up */
export const WALL = { x: 18.6, y: -10.6, long: 10.9, low: 10.115, high: 11.445 }
/** two years of ads, spring, summer, fall and winter; then the first one again. None of them is a real brand: the shops are the painting's own people */
export const ADS = [
  { reads: 'SEED · FEED · LIME', for: 'seed, feed and lime', ground: '#d8cdae', main: '#24482f', trim: '#9a2f1f' }, { reads: 'COLD ROOT BEER 5¢', for: 'cold root beer', ground: '#66302a', main: '#ded5bb', trim: '#dba52c' },
  { reads: 'CHEW GOOD PLUG 10¢', for: 'plug tobacco', ground: '#17181a', main: '#e3b02c', trim: '#e2dcc8' }, { reads: 'EAT AT GUS’S CAFE', for: 'Gus’s café', ground: '#2a3548', main: '#e6dcc0', trim: '#dba52c' },
  { reads: 'ANNA BAKES BREAD', for: 'Anna’s bread', ground: '#c9922f', main: '#33190f', trim: '#f0e6cc' }, { reads: 'COME TO THE FAIR, AUG 9–14', for: 'the county fair', ground: '#dcd6c4', main: '#8f2018', trim: '#1f3b66' },
  { reads: 'BUCKWHEAT FLOUR', for: 'buckwheat flour', ground: '#2c453b', main: '#e4dabd', trim: '#dba52c' }, { reads: 'CARL MENDS SHOES', for: 'Carl’s shoe repair', ground: '#3b1f14', main: '#e3d6b4', trim: '#d1872c' }]
export const adOf = (i) => ((i % ADS.length) + ADS.length) % ADS.length

/** their day, in hours: up on the roof, brush on the wall, lunch, back to it, and the latest they stop */
export const UP = 7.85, ON = 7.97, NOON = 12, BACK = 12.67, OFF = 16.2, TOTAL = 27, SECOND = 1 / 3600
const START = [[3, 22], [6, 14], [9, 13], [11, 16]] // they come on the first Monday from here on
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), at = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) + DAWN * HOUR - EPOCH) / DAY)
const falling = (n, h) => { const all = (EPOCH + n * DAY) / HOUR - DAWN + h, o = weather(seasonOn(all), all, 'any'); return Math.max(o.rain, o.snow) > .05 }
// until when they can paint on a day: not on weekends or holidays, not on a wall that is about to get wet
const until = (n) => { const { week } = dateOf(n); if (week === 0 || week === 6 || holiday(n)) return 0; for (let h = 7.2; h < OFF + .4; h += .1) if (falling(n, h)) return h < 9.8 ? 0 : h < BACK + .7 ? Math.min(NOON, h - .25) : Math.min(OFF, h - .25); return OFF }
/** hours of painting between the morning and h */
export const worked = (h) => clamp(Math.min(h, NOON) - ON, 0, 9) + clamp(h - BACK, 0, 9)
const when = (w) => w <= NOON - ON ? ON + w : BACK + w - (NOON - ON)
const jobs = new Map()
/** the i-th time the wall is painted, counted from the spring of 1953: the days they work on it, with the hours that went before */
export function job(i) {
  let j = jobs.get(i); if (j) return j; const y = 2026 + Math.floor(i / 4), days = []; let n = at(y, ...START[((i % 4) + 4) % 4]), done = 0; while (dateOf(n).week !== 1) n++
  for (; done < TOTAL - 1e-9; n++) { const off = until(n); if (!off) continue; const left = TOTAL - done, last = worked(off) >= left; days.push({ n, job: i, first: !days.length, last, before: done, quit: last ? when(left) : off }); done += Math.min(left, worked(off)) }
  jobs.set(i, j = { i, days, from: days[0].n, to: days.at(-1).n }); return j }
/** the day's work on day n of the book, or null */
export const shift = (n) => { const i = (dateOf(n).y - 2026) * 4; for (let q = 0; q < 4; q++) { const j = job(i + q); if (n >= j.from && n <= j.to) return j.days.find((d) => d.n === n) ?? null } return null }
/** the next day they come, after day n */
export const nextShift = (n) => { for (let i = (dateOf(n).y - 2026) * 4; ; i++) { const j = job(i); if (j.to <= n) continue; return j.days.find((d) => d.n > n) } }
/** how the wall stands at a moment: the i-th painting of it, hours: how much of the work is done, age: days since it was finished */
export function wallAt(ms) {
  const n = dayAt(ms), h = (ms - EPOCH - n * DAY) / HOUR + DAWN; let i = (dateOf(n).y - 2026) * 4 + 3; while (job(i).from > n) i--
  const J = job(i); let hours = 0; for (const d of J.days) if (d.n < n) hours = d.before + worked(d.quit); else if (d.n === n) hours = d.before + worked(Math.min(h, d.quit)); hours = Math.min(TOTAL, hours)
  return { i, J, n, h, hours, busy: hours < TOTAL - 1e-9, age: Math.max(0, n - J.to), before: Math.max(0, J.from - job(i - 1).to) } }

// --- who paints what, in which order. Al has the left half, Pete the right. Each goes from left to right, a strip as wide as he can reach, and in every strip from the top down
const HALF = 5.45, cut = (key, a, b, n, w, art) => Array.from({ length: n }, (_, i) => ({ key, a: a + (b - a) * i / n, b: a + (b - a) * (i + 1) / n, w, art }))
const all = (a, b) => [...cut('white', a, b, 11, .64), ...cut('chalk', a, b, 11, .145), ...cut('ground', a, b, 11, .56)]
const PLAN = { al: [...all(0, HALF), ...cut('letters', .3, 2.18, 4, .83), ...cut('letters', 3.22, HALF, 5, .83), ...cut('trim', 0, HALF, 11, .3)], pete: [...all(HALF, 2 * HALF), ...cut('letters', 6.5, 8.6, 5, .83), ...cut('trim', HALF, 9, 7, .3), ...cut('trim', 9, 10.9, 4, 1.2, true)] }
for (const k in PLAN) { const s = TOTAL / PLAN[k].reduce((a, p) => a + p.w, 0); let t = 0; for (const p of PLAN[k]) { p.from = t; p.lasts = p.w * s; t += p.lasts } }
// how far down a strip is when a share r of its time has passed, 0 at the top and 1 at the foot. Where only the border runs through, first the line above, then the one below
const down = (p, r) => p.key === 'letters' ? .1 + .8 * r : p.key === 'trim' && !p.art ? r < .5 ? .14 * r : .93 + .14 * (r - .5) : r
/** what one of them is painting when that many hours are done: the strip, since when (hours), the one before it, and how far down */
export function strip(who, hours) { const P = PLAN[who]; let i = P.length - 1; while (i && P[i].from > hours) i--; const p = P[i], r = clamp((hours - p.from) / p.lasts); return { p, i, r, was: P[i - 1] ?? null, since: hours - p.from, left: p.from + p.lasts - hours, down: down(p, r), mid: (p.a + p.b) / 2 } }
export const COLUMNS = 218, KEYS = ['white', 'ground', 'letters', 'trim', 'chalk']
/** the same for the whole wall: for every five centimetres of it and every coat, how far down the paint has come */
export function fronts(hours, out = new Float32Array(COLUMNS * 8)) { out.fill(-.3); for (const who in PLAN) { const now = strip(who, hours); PLAN[who].forEach((p, i) => { if (i > now.i) return; const v = i < now.i || now.r >= 1 ? 1.3 : now.down, k = KEYS.indexOf(p.key); for (let c = Math.round(p.a / WALL.long * COLUMNS); c < Math.round(p.b / WALL.long * COLUMNS); c++) out[(k < 4 ? c * 4 + k : (COLUMNS + c) * 4)] = v }) } return out }
/** what they are at just now, in a word */
export const stage = (hours) => { const a = strip('al', hours).p.key; return a === 'trim' && strip('pete', hours).p.key === 'letters' ? 'letters' : a }
