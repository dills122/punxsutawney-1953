// How the street fills and empties over a day and a week. Shares run from 0 (nobody) to 1 (a busy afternoon); hours are the town's, and may count on past 24 from one day to the next.
import { dice } from './people.js'
const roll = dice('hours'), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k)
const read = (T, h) => { h = ((h % 24) + 24) % 24; let i = 0; while (i < T.length - 2 && h > T[i + 1][0]) i++; const [a, u] = T[i], [b, v] = T[i + 1]; return u + (v - u) * ease(clamp((h - a) / (b - a))) }
// a working day: the mill's early shift, school, noon, stores closing. Saturday: everybody comes to town and stays into the evening. Sunday: church, twice
const WALK = [[[0, .1], [1, .06], [2.6, .03], [4, .03], [5.4, .12], [6.8, .42], [8.2, .72], [10, .6], [12.1, .95], [13.6, .66], [15.4, .9], [17.3, 1], [18.8, .55], [20.4, .48], [21.6, .4], [22.8, .2], [24, .1]],
  [[0, .16], [1, .08], [2.6, .03], [4.5, .03], [6.8, .3], [9, .85], [11.2, 1.1], [14, 1.15], [17, 1.15], [18.9, 1.35], [21, 1.25], [22.6, .7], [23.8, .3], [24, .26]],
  [[0, .2], [1, .1], [2.6, .03], [6, .05], [8, .22], [9.4, .7], [10.2, .3], [10.8, .95], [11.3, .22], [12.15, 1.05], [13.2, .42], [15.5, .38], [17.5, .3], [19.3, .42], [21.2, .3], [22.5, .12], [24, .08]]]
const CARS = [[[0, .14], [2, .06], [4.4, .08], [6.4, .5], [8, .95], [10, .7], [12, .9], [15.4, .9], [17.2, 1.1], [19, .6], [21.4, .5], [23, .25], [24, .14]], [[0, .22], [2, .08], [4.6, .06], [7, .4], [9.4, .9], [12, 1.05], [17, 1.1], [19, 1.2], [21.4, 1.1], [23, .5], [24, .26]], [[0, .2], [2, .06], [6, .06], [9, .55], [11, .7], [12.4, .95], [14, .7], [17, .6], [21, .4], [23, .15], [24, .1]]]
/** 0 to 6, Sunday first. A small number is just an hour, and that is always a Saturday's */
export const weekday = (all) => all < 1000 ? 6 : new Date(Math.floor(all / 24) * 864e5).getUTCDay()
const DATES = (all) => new Date(Math.floor(all / 24) * 864e5)
/** a day when the shops stay shut and the street is a Sunday's (book.js names the same ones) */
export const closed = (all) => { if (all < 1000) return false; const d = DATES(all), m = d.getUTCMonth() + 1, n = d.getUTCDate(), w = d.getUTCDay(), k = m * 100 + n; return k === 101 || k === 530 || k === 704 || k === 1225 || m === 9 && w === 1 && n < 8 || m === 11 && w === 4 && n > 21 && n < 29 }
/** New Year's Eve: hours from the turn of the year, from eight in the evening (-4) until three in the morning; null at any other time */
export const eve = (all) => { if (all < 1000) return null; const m = Math.floor((all + 4) / 24) * 24, d = DATES(m); return d.getUTCMonth() === 0 && d.getUTCDate() === 1 && all - m < 3 ? all - m : null }
/** a Saturday, and the small hours after it, when the mine has paid: every other one */
export const payday = (all) => { if (all < 1000) return false; const d = DATES(all - 4), n = d.getUTCDate(); return d.getUTCDay() === 6 && (n > 7 && n < 15 || n > 21 && n < 29) && !closed(all - 4) }
/** the first payday Saturday of July, in the year of all: hours at which that day begins */
export const payOf = (all) => { let d = Date.UTC(DATES(all).getUTCFullYear(), 6, 8) / 36e5; while (!payday(d + 20)) d += 24; return d }
// on payday nobody is in a hurry to get home; and who is out on New Year's Eve, around midnight mostly standing still
const PAY = [[0, .42], [1, .14], [2.6, .03], [15, 1.15], [17, 1.45], [18.9, 2.05], [21, 2.0], [22.3, 1.45], [23.3, .85], [24, .42]], PAYCARS = [[0, .5], [1.4, .1], [16, 1.05], [19, 1.25], [21.6, 1.25], [23.2, .85], [24, .5]]
const EVE = [[-4, .48], [-3, .62], [-1.6, .85], [-.7, .8], [-.25, .35], [-.03, .12], [.08, .2], [.25, .95], [.7, .7], [1.3, .25], [2.2, .05], [3, .03]], EVECARS = [[-4, .5], [-1.5, .6], [-.3, .4], [-.02, .1], [.06, .1], [.25, .6], [.7, .6], [1.4, .2], [3, .05]]
const along = (T, q) => { let i = 0; while (i < T.length - 2 && q > T[i + 1][0]) i++; const [a, u] = T[i], [b, v] = T[i + 1]; return u + (v - u) * ease(clamp((q - a) / (b - a))) }
const kind = (all) => { const d = weekday(all); return closed(all) ? 2 : d === 6 ? 1 : d === 0 ? 2 : 0 }
// Groundhog Day. No count of the crowd in the fifties has turned up; before the sixties the sighting itself was a small affair up at the Knob, and downtown was where everybody else went. So how big it gets goes by the day of the week:
// from Thursday to Saturday the town is packed from before daylight until the stores close, on a Sunday it is lively, and early in the week it is a good deal quieter, though never an ordinary day
const BIG = [.42, .22, .22, .22, 1, 1, 1], PACKED = [[0, .2], [3.8, .06], [4.8, .4], [5.8, 2], [7, 3.2], [7.7, 2.2], [8.17, 1.9] /* by then they stand at the curb */, [8.6, 3.8], [9.6, 3.5], [11, 3.3], [12.3, 3.8], [14, 3.4], [17.2, 3.6], [19.4, 3.4], [21, 2.7], [22.4, 1], [23.5, .4], [24, .3]], JAM = [[0, .2], [4.4, .1], [5.8, .9], [8, 1.15], [21, 1.1], [22.6, .5], [24, .2]]
/** is it February 2? */
export const isHog = (all) => { if (all < 1000) return false; const d = new Date(Math.floor(all / 24) * 864e5); return d.getUTCMonth() === 1 && d.getUTCDate() === 2 }
/** how big a Groundhog Day it is, from 0 (any other day) to 1 */
export const hogsize = (all) => isHog(all) ? BIG[weekday(all)] : 0
/** the first Groundhog Day from the start of this year on that is one of the big ones: midnight of it */
export const bigHog = (all) => { for (let y = new Date((all < 1000 ? 0 : all) * 36e5).getUTCFullYear(); ; y++) { const d = Date.UTC(y, 1, 2) / 36e5; if (hogsize(d) === 1) return d } }
/** when it is to be seen on television, and the town is full of it: from ten days or so before until the night after. first: nobody has ever sent it out live before. day: midnight of that February 2 */
export const onAir = (all) => { if (all < 1000) return null; const d = new Date((all - 3) * 36e5), y = d.getUTCFullYear(), k = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); return y > 2026 && k > 122 && k < 203 ? { first: y === 2027, day: Date.UTC(y, 1, 2) / 36e5, today: isHog(all) } : null }
/** the club's morning, in hours of the town: off up the hill, Mahoning closed to cars, the club coming down it, and open again */
export const PARADE = { up: 6.75, shut: 8.07, start: 8.125, open: 8.19 }
/** is Mahoning closed to cars because the club is coming down it? */
export const shutFor = (all) => { if (!isHog(all)) return false; const h = all % 24; return h > PARADE.shut && h < PARADE.open }
export const walkers = (h) => { const k = hogsize(h), v = read(WALK[kind(h)], h) * (kind(h) === 1 ? 1 : .82), q = eve(h); if (q != null) return along(EVE, q); if (payday(h)) return Math.max(v, read(PAY, h)); return k ? Math.max(v, v + (read(PACKED, h) - v) * k) : v }
export const cars = (h) => { const k = hogsize(h), v = read(CARS[kind(h)], h), q = eve(h); if (q != null) return along(EVECARS, q); if (payday(h)) return Math.max(v, read(PAYCARS, h)); return k ? shutFor(h) ? -1 : Math.max(v, v + (read(JAM, h) - v) * k) : v }
/** when the store doors are open: until half past five, but late on Fridays and Saturdays. The drugstore and the lunch counters keep on until ten. On Groundhog Day they all open early, only not on a Sunday, and a Thursday runs late as well */
export const stores = (all) => { const d = weekday(all), h = ((all % 24) + 24) % 24, hog = isHog(all); return d !== 0 && !closed(all) && h > (hog ? 6.9 : 8.6) && h < (d >= 5 || hog && d === 4 ? 21.05 : 17.6) }
export const counters = (all) => { const h = ((all % 24) + 24) % 24; return h > (isHog(all) ? 5.2 : weekday(all) === 0 || closed(all) ? 9 : 6.6) && h < 22 || (eve(all) ?? 9) < 1.2 }
/** February 2 while people are about: from before sunrise until they have all gone home */
export const hogday = (all) => { if (!isHog(all)) return 0; const h = all % 24; return ease(clamp((h - 5) / .6)) * (1 - ease(clamp((h - 21.4) / 1.2))) }
/** Easter Sunday of a year, as the paper's year has it, on the nearest Sunday: the day of the month, counted from March 1 */
const EASTERS = new Map(), easterOf = (y) => { if (EASTERS.has(y)) return EASTERS.get(y); const p = y - 73, a = p % 19, b = Math.floor(p / 100), c = p % 100, d = b >> 2, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, k = c >> 2, l = (32 + 2 * (b % 4) + 2 * k - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114, day = Math.round(Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1) / 864e5), w = (day + 4) % 7, at = day - (w > 3 ? w - 7 : w); EASTERS.set(y, at); return at }
/** is it that Sunday? */
export const isEaster = (all) => all > 1000 && Math.floor(all / 24) === easterOf(new Date(all * 36e5).getUTCFullYear())
/** Easter Sunday while people are out in their new hats: from before the first church until the middle of the afternoon */
export const easter = (all) => { if (!isEaster(all)) return 0; const h = all % 24; return ease(clamp((h - 6.6) / .4)) * (1 - ease(clamp((h - 17) / 1.2))) }
let rain = null
/** tell the hours what the rain is doing: a function from hours to 0..1, or null for a dry year */
export const rainFrom = (f) => { rain = f }
export const raining = (h) => rain ? rain(h) : 0
// What hangs over the street, by month and day; whatever is hung or taken down is so before five in the morning
const hung = (all) => { const d = new Date((all - 5) * 36e5); return (d.getUTCMonth() + 1) * 100 + d.getUTCDate() }
/** the faces of the veterans on the lamp posts: from the week before Decoration Day until after November 11. A small hour is a fixed day of its season */
export const heroes = (all, season) => all < 1000 ? season === 'summer' || season === 'autumn' : hung(all) >= 522 && hung(all) < 1115
/** the banners of the Groundhog Festival, the weeks before the Fourth and a day after it; and the week it is on */
export const festival = (all) => all >= 1000 && hung(all) >= 620 && hung(all) < 706
export const festive = (all) => festival(all) && hung(all) >= 628
/** a word across Findley for the new year */
export const turning = (all) => all >= 1000 && (hung(all) >= 1228 || hung(all) < 103)
/** the evening of the Fourth, and when the fireworks are */
export const fourth = (all) => all >= 1000 && hung(all) === 704, SHOW = { from: 21.75, to: 22.08 }
