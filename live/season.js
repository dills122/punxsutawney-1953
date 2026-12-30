// What the time of year changes: which picture, how high the sun climbs, what people wear, how many come out, and the weather.
import { dice } from './people.js'
const roll = dice('weather'), clamp = (v) => Math.max(0, Math.min(1, v)), ramp = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k) }
// day: midnight in town, on the date the season's sun is taken from. own: files that differ from summer's, in data/<season>/
const LIGHT = ['a', 'b', 's0', 's1', 's2', 's3', 's4', 's5'].map((k) => `light-${k}.bin`)
export const SEASONS = {
  spring: { name: 'Spring', wet: 'spring-wet-view', day: Date.UTC(2026, 3, 25, 4), crowd: .95, clothes: 'fresh', smoke: .4, own: [], borrow: { 'shade-v.bin': 'winter', 'shade-i.bin': 'winter' } },
  summer: { name: 'Summer', wet: 'summer-wet-view', day: Date.UTC(2026, 5, 20, 4), crowd: 1, clothes: 'light', smoke: .16, own: [] },
  autumn: { name: 'Autumn', wet: 'autumn-wet-view', day: Date.UTC(2026, 9, 17, 4), crowd: .95, clothes: 'mild', smoke: .62, own: [] },
  winter: { name: 'Winter', day: Date.UTC(2026, 11, 28, 5), crowd: .78, clothes: 'warm', smoke: .95, own: [...LIGHT, 'shade-v.bin', 'shade-i.bin', 'place.json'] } }
/** where a season keeps one of the files that differ from season to season */
export const fileOf = (time, f) => { const s = SEASONS[time], at = s.borrow?.[f] ?? (s.own.includes(f) ? time : null); return at ? `${at}/${f}` : f }
/** one letter for a season */
export const mark = (time) => time === 'spring' ? 'p' : time[0]
/** the season at an hour that counts on from 1970 on the town's clock. Spring begins in the mud, when the snow is off, and ends with May */
export const seasonOn = (all) => { const d = new Date(all * 36e5), k = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); return k >= 1201 || k < 316 ? 'winter' : k < 601 ? 'spring' : k >= 922 ? 'autumn' : 'summer' }
/** how far the leaves are out, 0 to 1: buds until the middle of April, all of it by the last week of May */
const LEAVES = [[405, 0], [418, .1], [425, .24], [504, .52], [512, .82], [522, 1]]
export const leafing = (all) => { const d = new Date(all < 1000 ? SEASONS.spring.day + all * 36e5 : all * 36e5), k = d.getUTCMonth() * 31 + d.getUTCDate() + (all % 24) / 24, at = (md) => (Math.floor(md / 100) - 1) * 31 + md % 100; let i = 0; while (i < LEAVES.length - 2 && k > at(LEAVES[i + 1][0])) i++; const [a, u] = LEAVES[i], [b, v] = LEAVES[i + 1]; return u + (v - u) * clamp((k - at(a)) / (at(b) - at(a))) }
/** which other picture lends its hills and trees, and how much of them is to be seen. In spring the green comes out over bare hills; in autumn the summer's green goes, all of it by the second week of October, and in November the leaves come down */
export const hills = (time, all) => { if (time === 'spring') return ['may-view', leafing(all)]; if (time !== 'autumn' || all < 1000) return [null, 0]; const n = (all / 24) - Date.UTC(new Date(all * 36e5).getUTCFullYear(), 8, 22) / 864e5; return n < 32 ? ['summer-view', 1 - ramp(0, 20, n)] : ['spring-view', ramp(38, 66, n)] }
/** the cold, for what people put on. In spring what is left of it: 1 in the middle of March, 0 at the end of May. In autumn what there is of it: 0 until the leaves turn, 1 at Thanksgiving */
export const chill = (all, time = 'spring') => { const d = new Date(all < 1000 ? SEASONS[time].day : all * 36e5), n = d.getUTCMonth() * 30.4 + d.getUTCDate(); return clamp(time === 'autumn' ? (n - 275) / 52 : (151 - n) / 76) }
// a day's rain: from when until when, and how hard. In summer some of it comes as a thunderstorm in the afternoon or the evening
const fall = (season, k) => { if (season === 'autumn') { if (roll(k, 'rains') >= .42) return null; const from = 5 + 16 * roll(k, 'from'); return { from, to: from + 2 + 5.5 * roll(k, 'long'), hard: .45 + .55 * roll(k, 'hard') } } if (roll(k, 'rains') >= .34) return null; const from = 5 + 16 * roll(k, 'from'), storm = from > 11.4 && roll(k, 'storm') < .52; return { from, to: from + .9 + 2.2 * roll(k, 'long'), hard: storm ? 1 : .45 + .55 * roll(k, 'hard'), storm: storm && { from, to: from + .5 + .55 * roll(k, 'core') } } }
/** the thunderstorm of day k (days from 1970), in hours of that day, if there is one */
export const stormOf = (season, k) => season === 'summer' ? fall(season, k)?.storm || null : null
/** fog in the valley: how thick, and when it has lifted. After a clear night, before the sun is high; most often in autumn */
export const mistOf = (season, k) => { if (roll(k, 'mist') >= { spring: .17, summer: .2, autumn: .36, winter: .07 }[season]) return null; const lift = 8.5 + 1.6 * roll(k, 'lift'); if (season === 'spring' || season === 'winter' ? weather(season, k * 24 + 6, 'any', false).grey > .1 : (fall(season, k)?.from ?? 99) < lift + .8 || (fall(season, k - 1)?.to ?? 0) > 23) return null; return { thick: .62 + .38 * roll(k, 'thick'), lift } }
const FLASH = 11 / 3600
/** the flashes of a thunderstorm: when (hours), how far off (km) and in which direction (1 is the left edge of the picture, -1 the right), and whether the bolt itself is seen. One at a time, half a minute or so apart: more would be hard on the eyes */
export const strikes = (season, all, sky, wide = .02) => { const o = [], add = (k, from, to, n) => { let h = from - .17 + .05 * roll(k, 'bolt'); for (let i = 0; h < to + .12 && i < n; i++) { const mid = clamp((h - from + .2) / .3) * clamp((to + .15 - h) / .3), far = 1.2 + 5.5 * roll(k, i, 'far') * (1.25 - mid); if (Math.abs(all - h - .5 * FLASH) < wide) o.push({ at: h, far, side: 1.7 * roll(k, i, 'side') - .85, bolt: roll(k, i, 'seen') < .55 && far < 5.2, k, i, n: k * 1000 + i }); h += (18 + 112 * roll(k, i, 'gap') ** 1.3 * (1.7 - mid)) / 3600 } }
  if (season !== 'summer' || sky === 'clear' || sky === 'falling' || sky === 'mist') return o; if (sky === 'storm') { const k = Math.floor(all); add(k, k + .12, k + .88, 200); return o } if (all < 1000) return o; const d = Math.floor(all / 24); for (const k of [d - 1, d]) { const s = stormOf(season, k); if (s) add(k, k * 24 + s.from, k * 24 + s.to, 200) } return o }
/** the first thunderstorm by daylight from July on, and the thickest fog in October, of the year an hour is in: when to go and see it */
const JULY = (all) => Date.UTC(new Date(all * 36e5).getUTCFullYear(), 6, 1) / 864e5
export const stormy = (all) => { for (let k = JULY(all); ; k++) { const s = stormOf('summer', k); if (s && s.from > 13 && s.from < 18.4 && new Date(k * 864e5).getUTCDay() || k > JULY(all) + 80) return k * 24 + (s?.from ?? 15) + .1 } }
export const foggy = (all) => { let best = null; for (let k = JULY(all) + 92, i = 0; i < 31; i++, k++) { const m = mistOf('autumn', k); if (m && new Date(k * 864e5).getUTCDay() && (!best || m.thick > best.thick)) best = { ...m, k } } return best ? best.k * 24 + best.lift - 1.35 : (JULY(all) + 100) * 24 + 7.35 }
/** What the sky is doing. mist: fog in the valley; storm: how near a thunderstorm is. grey: how much of it is one even cloud; snow, rain: how hard they fall; wet: how wet the streets are, which outlasts the rain.
 *  all: hours, counting on from day to day; a small number is just an hour of a fixed day: dry, or in winter with snow from the afternoon on.
 *  sky: 'clear', 'mist' or (in summer) 'storm' at any hour, or 'falling' for rain (in winter, snow) all day long; on the fixed day that is one long shower into the evening */
export function weather(season, all, sky, fogs = true) {
  const o = { grey: 0, snow: 0, rain: 0, wet: 0, mist: 0, storm: 0 }, winter = season === 'winter'; if (sky === 'clear') return o; if (sky === 'mist') return { ...o, mist: .92, grey: .12 }; if (sky === 'storm') return { ...o, grey: 1, rain: .82 + .18 * Math.sin(all * 23), wet: 1, storm: 1 }
  const snows = (from, to, hard) => { o.grey = Math.max(o.grey, ramp(from - 2.2, from - .1, all) * (1 - ramp(to + .2, to + 2.4, all))); o.snow = Math.max(o.snow, hard * ramp(from - .2, from + 1.1, all) * (1 - ramp(to - 1.1, to + .3, all))) }
  const rains = (from, to, hard) => { o.grey = Math.max(o.grey, ramp(from - 1.3, from - .1, all) * (1 - ramp(to - .1, to + 1.5, all))); o.rain = Math.max(o.rain, hard * ramp(from, from + .4, all) * (1 - ramp(to - .5, to, all))); o.wet = Math.max(o.wet, ramp(from, from + .5, all) * (1 - ramp(to + .8, to + 3.8, all))) }
  if (all < 1000) { if (winter) snows(14.6, 27, 1); else if (sky === 'falling') rains(16.6, 21.3, 1); return o }
  if (sky === 'falling') { const f = .78 + .2 * Math.sin(all * 1.9) * Math.sin(all * .7); return winter ? { ...o, grey: 1, snow: f } : { ...o, grey: 1, rain: f, wet: 1 } }
  const d = Math.floor(all / 24); for (let k = d - 1; k <= d + 1; k++) {
    if (winter) { if (roll(k, 'snows') < .62) { const from = k * 24 + 7 + 12 * roll(k, 'from'); snows(from, from + 4 + 8 * roll(k, 'long'), .45 + .55 * roll(k, 'hard')) } }
    else if (season === 'spring') { /* showers: over in an hour or so, and often another one later on */ if (roll(k, 'rains') < .46) { const from = k * 24 + 5 + 13 * roll(k, 'from'), to = from + .5 + 1.7 * roll(k, 'long'); rains(from, to, .4 + .6 * roll(k, 'hard')); if (roll(k, 'again') < .45) { const next = to + 1.6 + 3 * roll(k, 'gap'); rains(next, next + .4 + 1.2 * roll(k, 'long too'), .35 + .5 * roll(k, 'hard too')) } } }
    else { const f = fall(season, k); if (f) { const D = k * 24, s = f.storm; rains(D + f.from, D + f.to, f.hard); if (s) { o.storm = Math.max(o.storm, ramp(D + s.from - .55, D + s.from, all) * (1 - ramp(D + s.to - .1, D + s.to + .35, all))); if (all > D + s.to) o.rain *= 1 - .55 * ramp(D + s.to, D + s.to + .3, all) /* then it only rains */ } } } }
  if (fogs) { const m = mistOf(season, d), h = all - d * 24; if (m && h < m.lift) o.mist = m.thick * ramp(1.2, 4.4, h) * (1 - ramp(m.lift - 1.3, m.lift, h)) * (1 - o.rain) }
  return o
}
