// The Fourth of July, before a quarter to ten: families come out to where Findley Street gives a view of the hill, and to the near corners, and stand looking up until the last rocket (fireworks.js). Not in the rain.
import { Gathering, round } from './gather.js'
import { fourth, SHOW } from './hours.js'
import { drift } from './cast.js'
import { word, glance } from './manner.js'
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k), ramp = (a, b, v) => ease(clamp((v - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k, mixv = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), frac = (v) => v - Math.floor(v), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const HILL = -Math.PI / 2, LONG = (SHOW.to - SHOW.from) * 3600
export class Watchers extends Gathering {
  /** rain: how hard it rains at an hour */
  constructor(cast, places, rain) { super(cast, places.filter((p) => !p.eve && !p.dry && !p.tv && p.row < 2 && (p.y > 7 || p.y < -12) && Math.abs(p.x) < 18).map((p) => ({ ...p, look: HILL - .10 * Math.sign(p.x + 1) })), { name: 'july', seed: 404, every: [520, 260], id: 7e7 }); this.rain = rain; this.lead = 5400 }
  occasion(now) { if (!fourth(now)) return null; const at = Math.floor(now / 24) * 24 + SHOW.from; if (now < at - 1.6 || now > at + 1.2) return null; if (this.day !== at) { this.day = at; this.dry = [0, .1, .25].every((h) => this.rain(at + h) < .05) } return this.dry ? (now - at) * 3600 : null }
  full(h, p) { const q = h % 24 - SHOW.from; return (p.y > 0 ? .95 : .62) * ramp(-.85, -.02, q) * (1 - ramp(.22, .30, q)) }
  // nobody goes home before the last one
  until(at, p, k, till) { const s = this.start; return at > s - 2700 && at < s + LONG - 60 ? s + LONG + 14 + 420 * this.roll(p.i, k, 'last') ** 1.3 : till }
  // couples, friends, and many a child who may stay up tonight. All of them in a row, the children in front
  folk(p, k) { const id = `july${p.i}-${k}`, r = (q) => this.roll(id, q), kind = r('kind'), n = kind < .1 ? 1 : kind < .5 ? 2 : kind < .8 ? 3 : 4, kids = n > 2 ? n - 2 : n === 2 && r('kids') < .25 ? 1 : 0, man = r('man') < .5; return Array.from({ length: n }, (_, j) => { const kid = j >= n - kids, w = this.cast.dress(`${id}-${j}`, { kid, man: kid ? undefined : j ? !man : man }); w.parcel = w.bag = null; if (!kid) w.balloon = null
    return { id: `${id}-${j}`, w, kid, off: n === 1 ? .1 : n > 2 ? [-.5, .5, -.5, .5][j] : (j - .5) * .56, back: (n > 2 && j > 1 ? -.95 : 0) + (r('b' + j) - .5) * .2, along: n === 1 ? 0 : (j - (n - 1) / 2) * .5, deep: 0, stride: (1.12 + .14 * r('st' + j)) * (kid ? .72 : w.skirt ? .88 : 1), ph: r('ph' + j) } }) }
  stands(p, s, t, k, j, n, tell) { const { act, f, g } = p, w = f.w, id = f.ph * 60, q = this.q, r = frac(id * .7331), r2 = frac(id * 2.917), slow = Math.min(ramp(act.from - .3, act.from + 2.6, t), 1 - ramp(act.to - 2.3, act.to + .3, t)), on = ramp(-6 - 20 * r, -1 - 4 * r, q) * (1 - ramp(LONG + 5 + 5 * r, LONG + 9 + 8 * r, q)), mid = (n - 1) / 2, inward = n > 1 ? j < mid ? -1 : 1 : 0, way0 = g.place.look, side = Math.cos(way0) * Math.sin(p.d) - Math.sin(way0) * Math.cos(p.d) > 0 ? -1 : 1
    let way = way0 + .16 * drift(id, t * .05), look = mix(.55 * glance(id, t, 1.2), .22 * glance(id, t, .8), on), nod = mix(.03, -.30 - .06 * r, on)
    if (n > 1) { const talk = k * clamp(.35 + drift(g.id % 997, t * .06) * 1.7) * (1 - .75 * on), say = word(g.id % 97, t, n)(j); if (talk > .01) { tell(id, g.id % 97, say, talk * (f.kid ? .5 : 1)); look = mix(look, inward * side * .5, talk * (1 - on)) } }
    const hands = (o, a, grip) => { if (a <= .01) return; s.hands = { ...s.hands, ...Object.fromEntries(Object.entries(o).map(([q, to]) => [q, mixv(s.hands?.[q] ?? [q === 'r' ? -.235 : .235, .90, .05], to, a)])) }; if (grip) s.grip = { ...s.grip, ...grip } }
    // there is one: a child points, and now and then a grown-up does
    const point = on * k * clamp(drift(id + 9, t * .22) * 4 - (f.kid ? .7 : 2.5)); hands({ r: [-.16, f.kid ? 1.56 : 1.50, .46] }, point, { r: .7 })
    // hands on their hips, or behind their back, as one stands looking up for twenty minutes
    if (!f.kid && r2 < .34) hands({ r: [-.29, 1.02, -.02], l: [.29, 1.02, -.02] }, on * k * (1 - point) * .95, { r: .4, l: .4 }); else if (!f.kid && !w.skirt && r2 < .66) hands({ r: [-.05, .92, -.17], l: [.05, .92, -.17] }, on * k * (1 - point) * .95, { r: .4, l: .4 })
    // and when it is over they clap
    const o = Math.abs(Math.sin(t * 7.3 + id)), clap = k * ramp(LONG + 1 + 2.5 * r, LONG + 2.4 + 2.5 * r, q) * (1 - ramp(LONG + 7 + 5 * r2, LONG + 8.4 + 5 * r2, q)); hands({ r: [-.03 - .10 * o, 1.16, .30], l: [.03 + .10 * o, 1.13, .30] }, clap)
    s.d = round(f, 'way', s.d, way, slow); s.look = mix(s.look, look, k); s.nod = mix(s.nod, nod, k); s.lean -= .02 * on * k }
}
