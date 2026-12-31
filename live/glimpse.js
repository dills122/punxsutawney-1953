// The first thing to see: a finished painting of the town at about this hour, in about this weather, without anybody in it. It is there within a moment and stays until the living one takes over. stills.mjs makes them
import { sunTimes, dayOf } from './clock.js'
import { seasonOn, weather } from './season.js'
/** the hours there is a painting of, on the day of that moment */
export const hours = (all) => { const d = dayOf(all), { rise, set } = sunTimes(all), noon = (rise + set) / 2; return { late: d + 3, dawn: rise + .1, morning: (rise + noon) / 2, noon, afternoon: (noon + set) / 2, golden: set - .7, dusk: set + .35, night: d + 22 } }
/** the kinds of day there is a painting of: the weather in it (season.js), and in which of two years, because the ad on the wall is another one the next year (wall.js) */
export const KINDS = Object.fromEntries(['spring', 'summer', 'autumn', 'winter'].flatMap((s) => [[s, {}], [s + '-gray', s === 'winter' ? { grey: 1 } : { grey: 1, wet: .7 }]].flatMap(([k, w]) => [[k, { w, next: 0 }], [k + '-2', { w, next: 1 }]])))
/** which one is closest: its name */
export function glimpse(all, sky) {
  const at = hours(all), far = (h) => Math.min(...[-24, 0, 24].map((o) => Math.abs(h + o - all))), [name] = Object.entries(at).sort((a, b) => far(a[1]) - far(b[1]))[0], season = seasonOn(all), d = new Date(all * 36e5), year = d.getUTCFullYear() - (d.getUTCMonth() < 2 || d.getUTCMonth() === 2 && d.getUTCDate() < 16 ? 1 : 0) /* a winter belongs to the year it began in */
  return `${season}${weather(season, all, sky).grey > .5 ? '-gray' : ''}${year % 2 ? '-2' : ''}-${name}`
}
