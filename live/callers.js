// The Steeles of Plumville, who come to town by car: when, in what, who gets to come along, what they wear and what the painting says about them. parking.js does the driving.
import { dice } from './people.js'
import { weekday, closed, festival } from './hours.js'
import { looksFor } from './looks.js'
import { lin } from './figures.js'
import { PLACES } from './spots.js'

import { WHO, FULL, JOBS, TWELVE } from './family.js'

const roll = dice('the Steeles'), HOUR = 36e5
// the ones small enough to be taken along on a Saturday, two at a time, so that each has a turn
const SMALL = TWELVE.map((_, i) => i).filter((i) => TWELVE[i][1] < 14), turnOf = (day) => { const w = Math.floor((day + 3) / 7), n = SMALL.length, a = (w * 2) % n; return [SMALL[a], SMALL[(a + 1) % n]] }
/** a day's calls: which place at the curb is kept, from when to when (hours that count on from day to day), where they are going, in what, and who sits on which side. day: whole days since 1970, as in parking.js */
const known = new Map()
export function calls(day) {
  if (day < 40) return []; let o = known.get(day); if (o) return o; o = []; const noon = day * 24 + 12, w = weekday(noon), r = (q) => roll(day, q)
  if (!closed(noon) && w === 6 && r('stay home') < .92) { const kids = turnOf(day), from = day * 24 + 13.35 + .3 * r('from'); o.push({ i: 1, from, to: from + 1.55 + .45 * r('long'), id: `1/${day}/saturday`, guests: { key: 'saturday', to: 'murphyB', pace: .8, buys: true, kids, car: { kind: 'wagon', color: '#2d4436', top: null },
    left: [{ n: 0, who: 'farmer', off: .1, stride: 1.2 }], right: [{ n: 1, who: 'ma', off: 0, stride: 1 }, ...kids.map((q, j) => ({ n: 2 + j, look: 'steele' + q, kid: 1, off: j ? -.46 : .46, back: j ? .3 : .1, stride: .84 }))] } }) }
  if (!closed(noon) && w === 5 && r('stay home') < .85) { const from = day * 24 + 18.5 + .35 * r('from'); o.push({ i: 3, from, to: from + 1.3 + .5 * r('long'), id: `3/${day}/friday`, guests: { key: 'friday', to: 'feicht', pace: .86, buys: false, kids: [], car: { kind: 'pickup', color: '#566a5a', top: null }, left: [{ n: 0, who: 'son', off: .1, stride: 1.22 }], right: [{ n: 1, who: 'bride', off: .1, stride: 1.02 }] } }) }
  known.set(day, o); if (known.size > 400) known.delete(known.keys().next().value); return o }
export const callsAt = (i, day) => i === 1 || i === 3 ? calls(day).filter((c) => c.i === i) : []
const KEY = { farmer: 'saturday', ma: 'saturday', son: 'friday', bride: 'friday' }
/** the call somebody is on at an hour, or else the next one */
export function callOf(who, all) { const day = Math.floor(all / 24); for (let d = day; d < day + 60; d++) { const v = calls(d).find((c) => c.guests.key === KEY[who] && c.to > all - .06); if (v) return v } return null }

const and = (a) => a.join(' and '), names = (kids) => and(kids.map((q) => TWELVE[q][0]))
/** who had the turn to come along */
export const whoCame = (v) => names(v.guests.kids)
/** what the painting says about one of those who come by car. here: where they are on the street, if they are to be seen; car: where theirs stands */
export function caller(who, all, here, car) {
  const v = callOf(who, all), o = { name: FULL[who], trade: JOBS[who], more: MORE[who](v, all) }; if (!v || all < v.from - .012 && !here) return { ...o, says: AWAY[who](all), ...(v && { back: v.from * HOUR + 2e4 }) }
  const q = (all - v.from) * 60, left = (v.to - all) * 60, { kids } = v.guests, sat = v.guests.key === 'saturday', we = sat ? 'The Steeles' : and([WHO.son, WHO.bride]), door = PLACES[v.guests.to]
  if (q < 1) return { ...o, near: car, says: sat ? 'The Steeles are pulling in at the curb, all the way from Plumville.' : `${we} are in from Plumville in the pickup.` }
  if (q < 4 && (here || q < 2)) return { ...o, near: here ?? car, says: sat ? `The Steeles are going in to Murphy’s. ${names(kids)} came along this week.` : `${we} are going over to Feicht’s.` }
  if (left < 1.2 || here) return { ...o, near: here ?? car, says: sat ? `The Steeles are through at Murphy’s, and it is a drive home to Plumville.` : `${we} are heading home to Plumville.` }
  return { ...o, near: [...door, 1.5], says: INSIDE_[who](kids) } }
const INSIDE_ = {
  farmer: () => `${WHO.farmer} is at Murphy’s, looking at tools and holding the packages.`, ma: (kids) => `${WHO.ma} is at Murphy’s with a list for the whole house. ${names(kids)} ${kids.length > 1 ? 'are' : 'is'} at the candy counter.`,
  son: () => `${WHO.son} and ${WHO.bride} are at the soda counter at Feicht’s.`, bride: () => `${WHO.son} and ${WHO.bride} are at the soda counter at Feicht’s.` }
const AWAY = {
  farmer: (all) => { const h = all % 24; return h < 5 || h > 21 ? `${WHO.farmer} is asleep, over near Plumville. The cows are up at five.` : `${WHO.farmer} is on the farm, over near Plumville.` }, ma: (all) => { const h = all % 24; return h > 21.5 || h < 5 ? 'It is quiet at the Steeles’, over near Plumville.' : `${WHO.ma} is at home, over near Plumville, and has her hands full.` },
  son: () => `${WHO.son} is over near Plumville, giving his father a hand.`, bride: () => `${WHO.bride} is at home, over near Plumville.` }
const MORE = {
  farmer: () => 'Twelve children, and one station wagon.', ma: (v) => v && `${names(v.guests.kids)} ${v.guests.kids.length > 1 ? 'have' : 'has'} the turn to come along this week. The rest are waiting for theirs.`, son: (v, all) => festival(all) ? `${WHO.son} has offered to lend a hand with the Groundhog Festival.` : `${WHO.son} has eleven brothers and sisters.`, bride: () => `${WHO.bride} married into a family of twelve children, and has learned all the names.` }

// --- what the twelve wear: hand-me-downs, for the most part
const HAIR = ['#7a4a28', '#8a5a34', '#5a3420'], COAT = ['#7a5a34', '#4a5a3c', '#33506a', '#8a3a2c', '#5b6d85', '#6a5238'], SHIRT = ['#c9c2ae', '#a8b8a0', '#8fa3b8', '#d8c078', '#c98a7a', '#b8b2a2'], sets = {}
export function wear(clothes) { return sets[clothes] ??= { ...looksFor(clothes), ...Object.fromEntries(TWELVE.map(([, age, girl], i) => { const warm = clothes === 'warm', light = clothes === 'light', w = { k: Math.min(1, .5 + .026 * age), kid: 1, skin: lin(i % 2 ? '#e6bca0' : '#e0b394'), hair: lin(HAIR[i % 3]), top: lin((light ? SHIRT : COAT)[i % 6]), jacket: light ? 0 : 1, shoe: lin('#3a2a1c') }
  if (girl) Object.assign(w, { skirt: 1, flare: 1.04, legs: w.top, curls: i % 4 ? 1 : 0, ...(light ? { gown: 1, short: true, jacket: 0 } : { hat: lin(warm ? '#d9d2c0' : '#a8322a'), kind: warm ? 'knit' : 'cloche', jacket: 0 }) }); else Object.assign(w, { man: true, legs: lin('#46536a'), shirt: 1, ...(light ? { short: true } : { hat: lin(warm ? '#a8392e' : '#5a4a3a'), kind: warm ? 'knit' : 'cap', coat: warm ? 1 : 0 }) })
  if (warm) Object.assign(w, { scarf: lin(COAT[(i + 3) % 6]), glove: lin('#4a3324') }); return ['steele' + i, w] })) } }
