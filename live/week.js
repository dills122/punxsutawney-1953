// What happened in town in the seven days before an issue of the paper goes to press, and nothing else: read from the town book, everybody's walks, the sky, the coal truck's rounds and the wall.
// No visitor's choice of weather changes any of it. All hours count on from day to day ("all"), so whatever is printed can be gone to and looked at.
import { EPOCH, DAWN, HOUR, DAY, dateOf, holiday, school } from './book.js'
import { today } from './today.js'
import { seasonOn, weather, stormOf, mistOf } from './season.js'
import { shift, job, wallAt } from './wall.js'
import { sunTimes } from './clock.js'

/** day n of the book at hour h of its clock, as "all" */
export const hourAt = (n, h) => (EPOCH + n * DAY) / HOUR - DAWN + h
/** the paper comes out on Thursday mornings, when the boy sets up on his corner. The first one: January 8, 1953 */
export const FIRST = 7, OUT = 6.7
/** the latest issue that is out at an hour: 1 is the first, less than 1 none yet */
export const latest = (all) => Math.floor((all - hourAt(FIRST, OUT)) / 168) + 1
export const dayOfIssue = (k) => FIRST + 7 * (k - 1)

/** where on the street a spot is, the way people here would say it */
export function whereabouts(x, y) {
  if (y > 4) return x < -5 ? 'across from Murphy’s' : 'across from the men’s wear shop'
  if (y > -13.4) return x < -43 ? 'in front of Feicht’s' : x < -28 ? 'in front of McCrory’s' : x < -14.5 ? 'in front of Murphy’s' : x < -5 ? 'on Murphy’s corner' : x < 8.5 ? 'on the corner across from Murphy’s' : x < 18 ? 'outside the men’s wear shop' : x < 26.5 ? 'outside the variety store' : 'outside Joe’s grocery'
  if (y < -72) return 'at the foot of the hill'; if (x > 0) return y > -41 ? 'on Findley Street' : y > -50.5 ? 'outside the café' : y > -57 ? 'by the tailor shop' : 'on Findley Street, below the hill'
  return y > -41 ? 'on Findley Street' : y > -56 ? 'across from the café' : y > -62.5 ? 'by the bakery' : 'outside Carl’s shop' }

const plans = new Map()
/** everybody's walks on a day, whatever weather somebody has picked for the picture. R: the regulars, for their book and their ways */
function walks(R, n) { let T = plans.get(n); if (T) return T; const wet = (h) => { const all = hourAt(n, h); return weather(seasonOn(all), all, 'any').rain > .3 }; T = today(n, R.book.day(n), R.ways, { ...R.help, wet }); plans.set(n, T); if (plans.size > 21) plans.delete(plans.keys().next().value); return T }

/** the sky over one day, from five in the morning until midnight: what fell, from when to when (hours of the day), and how hard */
export function sky(n) {
  const falls = []; let now = null; for (let h = 5; h <= 24; h += 1 / 6) { const all = hourAt(n, h), o = weather(seasonOn(all), all, 'any'), kind = o.snow > .08 ? 'snow' : o.rain > .08 ? 'rain' : null; if (now && kind !== now.kind) { falls.push(now); now = null } if (kind) { now ??= { kind, from: h, to: h, hard: 0 }; now.to = h; now.hard = Math.max(now.hard, o.snow, o.rain) } } if (now) falls.push(now)
  const long = falls.filter((f) => f.to - f.from > .4), snow = long.reduce((a, f) => a + (f.kind === 'snow' ? f.to - f.from : 0), 0), rain = long.reduce((a, f) => a + (f.kind === 'rain' ? f.to - f.from : 0), 0); const k = Math.floor(hourAt(n, 12) / 24), time = seasonOn(k * 24 + 12); return { n, k, falls: long, snow, rain, dry: !long.length, storm: stormOf(time, k), fog: mistOf(time, k) } }

/** the week an issue looks back on: from the Thursday before through Wednesday night */
export function week(R, k) {
  const out = dayOfIssue(k), from = out - 7, days = Array.from({ length: 7 }, (_, i) => from + i), W = { k, out, from, days, date: dateOf(out), legs: [], chats: [], news: [], sky: days.map(sky), B: R.book.day(out - 1), was: R.book.day(from - 1), coal: 0 }
  for (const n of days) { const B = R.book.day(n), T = walks(R, n); for (const l of Object.values(T).flat()) { if (l.by) continue; W.legs.push({ ...l, n, hour: (l.start - EPOCH - n * DAY) / HOUR + DAWN }) } for (const e of B.news) W.news.push({ n, ...e })
    const d = dateOf(n); if (R.traffic && d.week) for (const h of [8.55, 10.9, 13.6, 15.9]) { const v = R.traffic.visit(hourAt(n, h)); if (v && !v.supper) { W.coal++; W.load ??= v.from + 1.5 / 60 } } }
  W.legs.sort((a, b) => a.start - b.start)
  for (const l of W.legs) { const m = l.meet; if (!m || l.who > m.other) continue; const p = R.help.stand(R.ways[l.step], m.at, m.side); W.chats.push({ a: l.who, b: m.other, n: l.n, hour: (m.until - EPOCH - l.n * DAY) / HOUR + DAWN, all: m.until / HOUR - 30 / 3600, lasts: 0, where: whereabouts(p.x, p.y) }) }
  /** the walks of somebody that begin with a step */
  W.of = (who, step) => W.legs.filter((l) => l.who === who && (step.includes('>') && !step.endsWith('>') ? l.step === step : l.step.startsWith(step)))
  W.sick = Object.entries(W.B.state.ill).filter(([, until]) => until > out).map(([who]) => who); W.better = Object.entries(W.B.state.ill).filter(([who, until]) => until > from && until <= out).map(([who, until]) => ({ who, n: until }))
  W.shifts = days.map(shift).filter(Boolean); W.hols = days.map((n) => [n, holiday(n)]).filter(([, h]) => h); W.lessons = days.filter(school)
  W.wall = wallAt((EPOCH + out * DAY)); return W }
export { dateOf, holiday, school, shift, job, sunTimes, EPOCH, DAY, HOUR }
