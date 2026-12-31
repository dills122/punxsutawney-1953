// What somebody asks for in the address, or by a note the page left for itself: which hour, which weather, which season
import { dayOf, hourOf, keyOf, fromKey } from './clock.js'
import { seasonOn } from './season.js'
const hours = (s) => { const [h, m = 0] = String(s).split(':').map(Number); return h + m / 60 }
/** the address of a moment: which hour, weather and season somebody asks for; nothing at all means live */
export function wanted(q, now) {
  const date = q.get('date') ? fromKey(q.get('date')) : null, season = q.get('season'), fits = (a) => !season || seasonOn(a) === season, o = { sky: ['clear', 'falling', 'mist', 'storm'].includes(q.get('sky')) ? q.get('sky') : 'any', all: null }
  let d = date ?? dayOf(now); if (date === null && !fits(d)) { const y = keyOf(now).slice(0, 4); d = fromKey(y + ({ summer: '-07-11', autumn: '-10-17', winter: '-12-19' }[season] ?? keyOf(now).slice(4))) }
  if (q.has('at') || d !== dayOf(now)) o.all = d + (q.has('at') ? hours(q.get('at')) : hourOf(now)); return o
}
