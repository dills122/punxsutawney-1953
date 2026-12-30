// What there is to see on a day, and what to call the hour. All of it is read from the sun, the weather, the calendar and the regulars' own plans.
import { dayOf, hourOf, sunTimes, keyOf, fromKey } from './clock.js'
import { weather, stormOf, mistOf } from './season.js'
import { hogday, isHog, bigHog, onAir, isEaster, easter, stores, PARADE, eve, payday, heroes, festival, festive, fourth, SHOW } from './hours.js'
import { first } from './words.js'
import { shift, nextShift, wallAt, stage, NOON, UP } from './wall.js'
import { dayAt, EPOCH, DAWN, DAY } from './book.js'
import { WHO } from './family.js'
import { calls } from './callers.js'
const HOUR = 36e5, week = (all) => new Date(dayOf(all) * HOUR).getUTCDay(), yule = (all) => { const d = new Date(dayOf(all) * HOUR), k = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); return k >= 1127 || k <= 106 }
// Thirty seconds into the procession the banner reaches the square at 8:08.
export const CLUB_TIME = PARADE.start + 30 / 3600
/** the name of a moment. D: the light and weather of it */
export function phase(all, D) {
  const h = hourOf(all), { rise, set } = sunTimes(all), w = week(all), sun = w === 0, sat = w === 6, open = stores(all)
  const ny = eve(all); if (ny != null && ny < .8) return ny < 0 ? 'New Year’s Eve' : 'Happy New Year'
  if (hogday(all) > .3) return h < rise - dayOf(all) - .6 ? 'Up before daylight' : h > PARADE.start - .01 && h < PARADE.start + .07 ? 'The Groundhog Club comes by' : h < 17.6 ? 'Groundhog Day' : 'Groundhog Night'; if (easter(all) > .5 && D.rain < .1) return 'Easter Sunday'; if (D.storm > .4) return 'Thunder over the hill'; if (fourth(all) && D.rain < .1 && h > SHOW.from - .4 && h < SHOW.to + .1) return 'Fireworks over the hill'; if (D.snow > .12) return 'Snow on Mahoning Street'; if (D.rain > .1) return 'Rain on Mahoning Street'
  if (D.mist > .3 && h > 4.5) return 'Fog in the valley'; if (all > rise - .75 && all < rise + .8) return 'First light'; if (all > set - 1.1 && all < set) return 'Golden hour'; if (all >= set && all < set + .7) return 'Blue hour'
  if (h >= 1 && h < 5) return 'The small hours'; if (h < 1) return payday(all) ? 'Payday night' : 'The last lights'; if (all < rise) return 'Before sunrise'
  if (sun) return h < 8.8 ? 'A quiet Sunday' : h < 12.3 ? 'Church bells' : h < 14 ? 'Sunday dinner' : h < 18 ? 'Sunday drivers' : 'Sunday evening'
  if (festive(all) && h > 9 && h < 17) return 'Groundhog Festival week'; if (h < 9) return sat ? 'Saturday morning' : 'Off to work and school'; if (h < 11.5) return sat ? 'Everybody comes to town' : 'Morning downtown'; if (h < 13.6) return 'Lunch counter hour'
  if (sat && h < (payday(all) ? 24 : 21.2)) return h < 17.5 ? 'Saturday downtown' : payday(all) ? 'Payday night' : 'Saturday night'; if (h > 15.3 && h < 16.6) return 'School is out'; if (h < 17) return 'Afternoon downtown'; if (h < 18.6) return 'Suppertime'
  return open ? 'Open until nine' : h < 21.6 ? yule(all) ? 'Christmas lights' : 'Evening lights' : 'A quiet night'
}
// the steps of the regulars that are worth a look: title, who to lean in on, and how long after its start (seconds)
const HALF = (h, a, b) => h < 12 ? a : b, LEGS = { boss: { 'watch': [`${WHO.boss} Moore watches a load go down`, 12], 'hillE>west': ['The Moores walk to church', 14] }, eddie: { 'papers': [(h, w) => w === 0 ? 'The big Sunday papers' : w === 4 && h < 12 ? 'The new Lantern is out' : HALF(h, 'Eddie sells the morning paper', 'Eddie is back on his corner'), 60] }, billy: { 'papers': [(h, w) => w === 4 && h < 12 ? 'The new Lantern is out' : HALF(h, 'Billy sells the morning paper', 'Billy is on the corner'), 60] }, ray: { 'buy:': ['Ray stops for a paper', 1], 'alleyE>west': [(h) => h < 17 ? 'Ray and Duke’s walk' : 'Ray and Duke, last time round', 14] },
  dot: { 'murphyC>feicht': ['Dot goes out for lunch', 5] }, walt: { 'crossing': ['Walt sees the children across', 60], 'east>door1': ['Walt tries every shop door', 32] }, stanley: { 'variety>mens': [(h) => HALF(h, 'The morning mail', 'The afternoon mail'), 1] }, gus: { 'sweep': ['Gus sweeps the café step', 20] }, joe: { 'crate1': ['Joe sets out the fruit', 0] }, frank: { 'door': [(h) => HALF(h, null, 'Frank takes a look at the street'), 10] },
  carl: { 'smoke': ['Carl steps out for a smoke', 10] }, margaret: { 'look:2': ['Margaret does the windows over', 5] }, vic: { 'northW>hill': ['The miners come home', 12], 'hillE>murphyC': ['Vic and the family come to town', 70] }, irene: { 'murphyC>hillE': ['Irene goes marketing', 3], 'hillE>grocer': ['Irene goes marketing', 70] }, tom: { 'feicht>northeast': ['Tom walks Betty home', 5], 'west>northeast': ['Tom and Betty go walking', 14] } }
const WALL_ = { white: 'The old ad comes off the wall', chalk: 'Al and Pete chalk the new ad', ground: 'A new color on the wall', letters: 'Al and Pete fill in the letters', trim: 'Last touches on the new ad' }
/** the day's list: [{ all, title, who }] in order. regulars has read an hour of that day */
export function moments(all, regulars, season, sky) {
  const d = dayOf(all), { rise, set } = sunTimes(d), w = week(all), list = [{ all: rise - .05, title: 'First light' }, { all: set - .75, title: 'Golden hour' }, { all: set + .3, title: yule(d) ? 'The Christmas lights come on' : 'The lamps come on' }, { all: d + 23.6, title: 'The last lights' }]
  if (eve(d + 23) != null) list.push({ all: d + 22.6, title: 'Paper hats on the corner' }, { all: d + 23.985, title: 'The last minute of the year' }); if (eve(d) != null) list.push({ all: d + .0006, title: 'The bells ring in the new year' }); if (payday(d + 20)) list.push({ all: d + 20.4, title: 'Payday: downtown is up late' })
  for (const [on, title] of [[(q) => heroes(q), 'The veterans go up on the lamp posts'], [festival, 'The Festival banners are up']]) if (on(d + 12) && !on(d - 12)) list.push({ all: d + 7.4, title }); if (fourth(d + 12)) list.push({ all: d + SHOW.from, title: 'Fireworks over the hill' })
  if (w === 0) list.push({ all: d + 10.905, title: 'Church bells' }); else list.push({ all: d + (w >= 5 || w === 4 && isHog(d) ? 20.9 : 17.45), title: 'The stores close' }); if (isHog(d)) list.push({ all: d + 6.2, title: 'Groundhog Day, before daylight' }, { all: d + 7.38, title: 'He looks out on the near corner' }, { all: d + CLUB_TIME, title: 'The Groundhog Club comes down Mahoning' }); const air = onAir(d + 9); if (air?.today) list.push({ all: d + 5.553, title: 'The man from television sets up' }); else if (air && !onAir(d - 9)) list.push({ all: d + 9.3, title: 'Signs go up: live on television' }); if (air && w) list.push({ all: d + 16.4, title: 'A crowd at the television set' }); if (isEaster(d + 12)) list.push({ all: d + 12.15, title: 'The Easter hats' })
  for (const l of regulars.between(d * HOUR, (d + 24) * HOUR)) { const at = (more) => ({ all: (l.start / 1000 + more) / 3600, who: l.who }); if (l.meet && l.who < l.meet.other) list.push({ ...at((l.meet.until - l.start) / 1000 - 30), title: `${first(l.who)} and ${first(l.meet.other)} stop to talk` })
    for (const [step, [title, wait]] of Object.entries(LEGS[l.who] ?? {})) if (step.includes('>') ? l.step === step : l.step.startsWith(step)) { const name = typeof title === 'function' ? title(hourOf(l.start / HOUR), w) : title; if (name) list.push({ ...at(wait), title: name }) } }
  for (const h of [8.6, 13.7, 17.75]) { const v = regulars.traffic?.visit(d + h); if (v) list.push({ all: v.from + (v.supper ? 4 : 1.5) / 60, title: v.supper ? 'Supper in the coal truck' : h < 12 ? 'The first load of coal' : 'Coal down the chute', who: 'coal' }) }
  for (const v of calls(Math.floor(d / 24 + .5))) list.push({ all: v.from + 40 / 3600, title: v.guests.key === 'saturday' ? 'The Steeles are in from Plumville' : `${WHO.son} and ${WHO.bride} Steele come in for a soda`, who: v.guests.left[0].who })
  // Al and Pete on the wall
  const S = shift(dayAt((d + 12) * HOUR)); if (S && regulars.between((d + 7) * HOUR, (d + 8) * HOUR).some((l) => l.who === 'al')) { const add = (h, title) => h < S.quit && list.push({ all: d + h, title, who: 'al' }), at = (h) => stage(wallAt((d + h) * HOUR).hours); add(UP + 90 / 3600, S.first ? 'The plank goes over the edge' : 'Al and Pete let themselves down'); add(9.6, WALL_[at(9.6)]); if (S.quit > 13) add(NOON + .12, 'Lunch three floors up'); if (at(14.3) !== at(9.6)) add(14.3, WALL_[at(14.3)]); if (S.last) list.push({ all: d + S.quit - .05, title: 'The new ad is done', who: 'al' }) }
  // the weather of the day, looked up every ten minutes
  if (sky === 'any') { const k = Math.floor(d / 24 + .5), storm = stormOf(season, k), fog = mistOf(season, k); if (storm) list.push({ all: d + storm.from + .12, title: 'Thunder over the hill' }, { all: d + storm.from + .3, title: 'Everybody under the awnings' }); if (fog?.thick > .7) list.push({ all: d + fog.lift - 1.75, title: 'Fog in the valley' }, { all: d + fog.lift - .55, title: 'The fog lifts' }); let was = 1; for (let h = d - 1 / 6; h < d + 24; h += 1 / 6) { const o = weather(season, h, sky), falls = Math.max(o.rain, o.snow); if (h >= d && falls > .12 && was <= .12) list.push({ all: h + .25, title: season === 'winter' ? 'Snow on Mahoning Street' : 'Rain on Mahoning Street' }); was = falls } }
  return list.filter((m) => m.all >= d && m.all < d + 24).sort((a, b) => a.all - b.all)
}
/** a few good moments to begin with, in the year of all */
export const SCENES = [
  { date: '05-09', sky: 'clear', at: (d) => sunTimes(d).rise + 3.1 }, { date: '04-01', sky: 'clear', at: (d) => { let q = d - 240; while (!isEaster(q + 12)) q += 24; return q + 12.12 } },
  { date: '07-11', sky: 'clear', at: (d) => sunTimes(d).set - .6 }, { date: '10-17', sky: 'clear', at: (d) => sunTimes(d).set - 1.5 }, { date: '09-26', sky: 'falling', at: (d) => sunTimes(d).set + .15 },
  { date: '01-16', sky: 'falling', at: (d) => sunTimes(d).set + .2 }, { date: '12-19', sky: 'clear', at: (d) => sunTimes(d).set + .5 }, { date: '02-02', sky: 'clear', at: (d) => bigHog(d) + CLUB_TIME } /* one that falls late in the week: that is when everybody comes */,
  { date: '09-14', sky: 'any', who: 'al', at: (d) => { const S = nextShift(nextShift(dayAt(d * HOUR) - 3).n); return (EPOCH + S.n * DAY) / HOUR - DAWN + 10.6 } }]
export const sceneAt = (s, all) => s.at(fromKey(keyOf(all).slice(0, 5) + s.date))
