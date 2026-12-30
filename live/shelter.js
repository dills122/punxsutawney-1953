// A thunderstorm in summer: whoever is out runs for Murphy's awnings and stands there with their back to the window until the worst is over. Now and then one of them holds out a hand to see.
import { Gathering, round } from './gather.js'
import { stormOf } from './season.js'
import { counters } from './hours.js'
import { drift } from './cast.js'
import { word, glance } from './manner.js'
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k), ramp = (a, b, v) => ease(clamp((v - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k, mixv = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), frac = (v) => v - Math.floor(v), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export class Shelter extends Gathering {
  /** sky: what kind of weather was asked for */
  constructor(cast, places, sky) { super(cast, places, { name: 'dry', seed: 211, every: [150, 110], id: 6e7 }); this.sky = sky; this.back = 34; this.lead = 400 }
  // the storm an hour belongs to: from and to, in hours counted from 1970. One that was asked for goes on all day, with a lull every four hours
  #storm(h) { const sky = this.sky(); if (sky === 'storm') { const from = Math.floor(h / 4) * 4; return { from, to: from + 3.75 } } if (sky !== 'any' || h < 1000) return null; const k = Math.floor(h / 24); for (const q of [k, k - 1]) { const s = stormOf('summer', q); if (s && h > q * 24 + s.from - .3 && h < q * 24 + s.to + .6) return { from: q * 24 + s.from, to: q * 24 + s.to } } return null }
  occasion(now) { const s = this.#storm(now); this.over = s ? (s.to - s.from) * 3600 : 0; return s ? (now - s.from) * 3600 : null }
  full(h) { const s = this.#storm(h); return s ? .94 * ramp(s.from - .035, s.from + .03, h) * (1 - ramp(s.to - .05, s.to + .06, h)) * (counters(h) ? 1 : .3) : 0 }
  until(at, p, k, till) { const end = this.start + this.over; if (this.over > 5400) return Math.min(at + 500 + 1300 * this.roll(p.i, k, 'last'), end + 40 + 420 * this.roll(p.i, k, 'last')); return at < end ? Math.max(till, end + 40 + 420 * this.roll(p.i, k, 'last') ** 1.3) : till }
  pace(r) { return 1.04 + .20 * r } // nobody strolls in this
  choose(ways, r) { /* the shortest way under the roof, more often than not */ const to = (w) => w[1] + 14 * frac(w[0] * .618 + r * 7); return [...ways].sort((a, b) => to(a) - to(b))[Math.floor(r * r * Math.min(4, ways.length))] }
  folk(p, k) { const id = `dry${p.i}-${k}`, r = (q) => this.roll(id, q), kind = r('kind'), n = kind < .5 ? 1 : kind < .94 ? 2 : 3, kids = n === 3 || n === 2 && r('kids') < .3 ? 1 : 0, man = r('man') < .5; return Array.from({ length: n }, (_, j) => { const kid = j >= n - kids, w = this.cast.dress(`${id}-${j}`, { kid, man: kid ? undefined : j && r('pair') < .6 ? !man : man }); w.balloon = null; return { id: `${id}-${j}`, w, kid, off: n === 1 ? .1 : (j - (n - 1) / 2) * .54, back: (r('b' + j) - .5) * .3, along: (j - (n - 1) / 2) * .46, deep: 0, stride: (1.16 + .14 * r('st' + j)) * (kid ? .72 : w.skirt ? .88 : 1), ph: r('ph' + j) } }) }
  stands(p, s, t, k, j, n, tell) { const { act, f, g } = p, w = f.w, id = f.ph * 60, q = this.q, r = frac(id * .7331), side = Math.cos(act.face) * Math.sin(p.d) - Math.sin(act.face) * Math.cos(p.d) > 0 ? -1 : 1, mid = (n - 1) / 2, inward = n > 1 ? j < mid ? -1 : 1 : 0, slow = Math.min(ramp(act.from - .3, act.from + 2.2, t), 1 - ramp(act.to - 2, act.to + .3, t)); let way = act.face + .22 * drift(id, t * .05), look = .6 * glance(id, t, 1.2) + .2 * act.turn, nod = -.12 + .14 * glance(id + 5, t, .8)
    if (n > 1 && !f.kid) { const talk = k * clamp(.2 + drift(g.id % 997, t * .06) * 1.7), say = word(g.id % 97, t, n)(j); if (talk > .01) { tell(id, g.id % 97, say, talk * .8); way += inward * side * .35 * talk; look = mix(look, inward * side * .5, talk) } }
    // a flash: everybody looks up at the hill
    const z = this.cast.struck; if (z && z.q < 4) { const to = wrap(Math.atan2(z.dir[1], z.dir[0]) - act.face), c = ramp(.12 + .3 * r, .5 + .3 * r, z.q) * (1 - ramp(1.6 + r, 2.9 + r, z.q)) * (r < .85 ? 1 : 0); look = mix(look, clamp(.8 * to, -.9, .9), c); nod = mix(nod, -.30, c); if (f.kid || r > .6) s.lean -= .05 * ramp(.1, .3, z.q) * (1 - ramp(.5, 1.3, z.q)) }
    // is it still coming down? A hand out past the edge of the canvas
    const feel = clamp(drift(id + 9, t * .11) * 4 - 2.6 + 1.5 * ramp(this.over - 400, this.over + 60, q)) * k; if (feel > .01 && !f.kid && !w.parcel && r > .35) { s.hands = { ...s.hands, r: mixv(s.hands?.r ?? [-.235, .90, .05], [-.16, 1.18, .50], feel) }; s.grip = { ...s.grip, r: -.2 }; nod = mix(nod, -.05, feel); look *= 1 - .6 * feel }
    s.d = round(f, 'way', s.d, way, slow); s.look = mix(s.look, look, k); s.nod = mix(s.nod, nod, k) }
}
