// New Year's Eve. From ten or so people come down to the corner in little groups, in paper hats, with horns; just before twelve they look at their watches, and then the church bell rings the year in.
// Nothing is stored: who stands where, and until when, follows from the date, as on Groundhog Day (hog.js).
import { Gathering, round } from './gather.js'
import { lin } from './figures.js'
import { eve } from './hours.js'
import { drift } from './cast.js'
import { word, glance } from './manner.js'
import { height } from './spots.js'
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k), ramp = (a, b, v) => ease(clamp((v - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k, mixv = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), frac = (v) => v - Math.floor(v)
const read = (T, h) => { if (h < T[0][0] || h > T.at(-1)[0]) return 0; let i = 0; while (i < T.length - 2 && h > T[i + 1][0]) i++; const [a, u] = T[i], [b, v] = T[i + 1]; return u + (v - u) * clamp((h - a) / (b - a)) }
// how much of the pavement by the corner is taken, by the hours from midnight
const HERE = [[-2.4, 0], [-1.5, .07], [-.8, .22], [-.4, .5], [-.15, .92], [0, .92], [.05, .3], [.4, .12], [.9, .05], [1.4, 0]]
const PAPER = ['#a8231e', '#c99a22', '#2f6a44', '#2b4d86', '#b8b4a6', '#8a2f5c'].map(lin), HORN = ['#b8292a', '#c9a02c', '#3b6fa0', '#c8c2b0'].map(lin), BITS = ['#d8d2c2', '#c23a30', '#d2a52e', '#3f7a54', '#4a72ac', '#d08aa0'].map(lin)
const LAST = 40 * 60, FALL = 150
export class NewYear extends Gathering {
  constructor(cast, places) { super(cast, places, { name: 'eve', seed: 97, id: 5e7 }) }
  occasion(now) { const q = eve(now) ?? (eve(now + .4) == null ? null : eve(now + .4) - .4); return q == null ? null : q * 3600 }
  full(h) { const q = eve(h); return q == null ? 0 : read(HERE, q) }
  // whoever is there shortly before midnight sees the new year in; and then they go home one after another
  until(at, p, k, till) { const s = this.start; return at > s - 1700 && at < s + 5 ? Math.max(till, s + 75 + 900 * this.roll(p.i, k, 'last') ** 1.25) : till }
  // couples, friends, a family that let the children stay up. Abreast on their way, in a ring while they stand
  folk(p, k, deep) { const id = `eve${p.i}-${k}`, r = (q) => this.roll(id, q), kind = r('kind'), n = kind < .06 ? 1 : kind < .50 ? 2 : kind < .78 ? 3 : 4, kids = n > 2 && r('kids') < .28 ? n - 2 : 0, man = r('man') < .5, pair = n === 2 && r('pair') < .78 || kids > 0, RING = [[[0, 0]], [[-.36, 0], [.36, 0]], [[-.44, 0], [.44, 0], [.02, .66]], [[-.42, 0], [.42, 0], [-.44, .76], [.44, .76]]][n - 1]
    return Array.from({ length: n }, (_, j) => { const kid = j >= n - kids, w = this.cast.dress(`${id}-${j}`, { kid, man: kid ? undefined : j === 0 ? man : pair && j === 1 ? !man : undefined }); w.parcel = w.balloon = w.bag = null; const q = (s) => r(s + j); if (q('hat') < (kid ? .85 : .58)) { w.party = PAPER[Math.floor(q('paper') * PAPER.length)]; w.trim_ = PAPER[Math.floor(q('trim') * PAPER.length)]; w.hat = w.kind = null } if (q('horn') < (kid ? .8 : .46)) w.horn = HORN[Math.floor(q('which') * HORN.length)]
      return { id: `${id}-${j}`, w, kid, pair: pair && j < 2, off: n === 1 ? .1 : n > 2 ? [-.5, .5, -.5, .5][j] : (j - .5) * .56, back: (n > 2 && j > 1 ? -.95 : 0) + (r('b' + j) - .5) * .2, along: RING[j][0], deep: deep * RING[j][1], stride: (1.12 + .14 * r('st' + j)) * (kid ? .72 : w.skirt ? .88 : 1), ph: r('ph' + j) } }) }
  /** how they behave: a chat in a ring, a look at the watch, and at twelve horns, hugs and arms in the air */
  stands(p, s, t, k, j, n, tell) { const { act, f, g } = p, w = f.w, id = f.ph * 60, q = this.q, r = frac(id * .7331), r2 = frac(id * 2.917), late = 1.4 * r * r, mid = Math.atan2(g.mid[1] - p.y, g.mid[0] - p.x), ring = n === 1 ? act.face : round(f, 'ring', act.face, mid, n === 2 ? .52 : .82), slow = Math.min(ramp(act.from - .3, act.from + 2.6, t), 1 - ramp(act.to - 2.3, act.to + .3, t))
    // the bell comes from up the hill, over the roofs. Everybody listens for it
    const hush = ramp(-14 - 5 * r, -9 - 4 * r, q) * (1 - ramp(.1, 2.4 + late, q)), joy = ramp(.15 + late, 1.1 + late, q) * (1 - ramp(45 + 50 * r2, 75 + 60 * r2, q)), glow = joy + .35 * ramp(60, 100, q) * (1 - ramp(400, 900, q))
    let face = ring + .22 * drift(id, t * .05), look = .5 * glance(id, t, 1.2), nod = f.kid ? -.10 : .05
    if (n > 1) { const talk = k * (1 - hush) * (1 - .75 * joy) * clamp(.65 + drift(g.id % 997, t * .06) * 1.7), say = word(g.id % 97, t, n)(j); if (talk > .01) tell(id, g.id % 97, say, talk * (f.kid ? .5 : 1)) }
    let way = round(f, 'hush', face, act.face + .35 * act.turn, .8 * hush); const hands = (o, a, grip) => { if (a <= .01) return; s.hands = { ...s.hands, ...Object.fromEntries(Object.entries(o).map(([q, to]) => [q, mixv(s.hands?.[q] ?? [q === 'r' ? -.235 : .235, .90, .05], to, a)])) }; if (grip) s.grip = { ...s.grip, ...grip } }
    look = mix(look, .25 * act.turn, hush); nod = mix(nod, -.22, hush)
    if (w.horn) { s.grip = { l: .1, r: 1 }; hands({ r: [-.22, 1.02, .22] }, k) }
    // the watch: some of the men, two or three times in the last minutes, and all of them at the very end
    if (!f.kid && !w.skirt && r < .62) { const at = [-560 + 200 * r2, -190 + 60 * r2, -52 + 14 * r2], c = k * Math.max(...at.map((a, i) => ramp(a, a + 1.2, q) * (1 - ramp(a + 5 + (i > 1 ? 22 : 0), a + 6.4 + (i > 1 ? 22 : 0), q)))); if (c > 0) { hands({ l: [.03, 1.17, .27] }, c, { l: .5 }); nod = mix(nod, .55, c); look *= 1 - c } }
    // two who belong together: they turn to each other and hold on for a while
    let hug = 0; if (f.pair && !f.kid) { const h = frac(g.id * .3183), a = 1.2 + 2.2 * h, b = a + 7 + 9 * h; hug = k * ramp(a, a + 1.9, q) * (1 - ramp(b, b + 2.2, q)); if (hug > 0) { const o = g.folk[1 - j]?.now, to = o ? Math.atan2(o[1] - p.y, o[0] - p.x) : mid; way = round(f, 'hug', way, to, hug); s.near = hug; look *= 1 - hug; nod = mix(nod, w.skirt ? -.10 : .16, hug); hands(w.skirt ? { r: [-.13, 1.40, .36], l: [.15, 1.36, .36] } : { r: [-.20, 1.10, .38], l: [.20, 1.16, .38] }, hug, { l: 0, r: w.horn ? 1 : 0 }) } }
    // friends shake hands on it
    const free = (1 - hug) * k; if (!f.kid && !f.pair && n > 1 && j < 2 && !w.skirt && !g.folk[1 - j].w.skirt && !g.folk[1 - j].kid) { const c = free * ramp(6, 7.4, q) * (1 - ramp(11, 12.4, q)); if (c > 0) { const o = g.folk[1 - j].now; if (o) way = round(f, 'hand', way, Math.atan2(o[1] - p.y, o[0] - p.x), .85 * c); hands({ r: [-.05, 1.02 + .03 * Math.sin(q * 9), .34] }, c, { r: .5 }) } }
    // horns, a few of them already on the way there; arms up; clapping
    const toot = clamp(drift(id + 3, t * .30) * 3.2 + (joy > .1 ? .75 : -1.35 - .8 * (1 - glow))) * free * Math.max(joy, .8 * (1 - hush) * clamp(glow + .55)) * (n > 1 || joy > .1 ? 1 : 0) * (q < 0 || r > .5 ? 1 : ramp(6 + 4 * r2, 8 + 4 * r2, q))
    if (w.horn) { s.blow = toot; hands({ r: [-.075, 1.50, .235] }, toot); nod = mix(nod, -.12, toot) }
    const cheer = joy * free * (1 - toot) * clamp(drift(id + 9, t * .24) * 2.6 + (q < 14 ? 1.6 : f.kid ? .5 : -.1)); if (cheer > .01) { const o = .05 * Math.sin(t * 6.1 + id), both = r2 < .45 || f.kid; hands({ [w.horn || both ? 'r' : 'l']: [w.horn || both ? -.30 + o : .30 + o, f.kid ? 1.66 : 1.64, .12], ...(both && { l: [.31 - o, f.kid ? 1.62 : 1.60, .12] }) }, cheer, { l: -.05, r: w.horn ? 1 : -.05 }); nod = mix(nod, -.14, cheer); s.lean -= .03 * cheer }
    if (!w.horn && !cheer && joy > .1 && r2 > .55) { const o = Math.abs(Math.sin(t * 7.3 + id)), c = joy * free * clamp(drift(id + 4, t * .16) * 3 + .8); hands({ r: [-.03 - .10 * o, 1.16, .30], l: [.03 + .10 * o, 1.13, .30] }, c) }
    s.d = round(f, 'way', s.d, way, slow); s.look = mix(s.look, look, k); s.nod = mix(s.nod, nod, k); f.now = [p.x, p.y] }
  /** bits of colored paper: thrown up when the bell begins, and lying about in the snow until long after */
  draw(B, stage, t) { const q = this.q; if (!this.on || q < 0 || q > LAST + 1500) return; const quick = this.off > 1e17, r = (i, w) => this.roll('bit', i, w)
    for (let i = 0; i < 420; i++) { const born = .6 + 26 * r(i, 'b') ** 2.2, a = q - born; if (a < 0) continue; const p = this.places[Math.floor(r(i, 'p') * this.places.length)], gone = LAST * (.35 + .9 * r(i, 'gone')), size = ramp(gone + 25, gone, a); if (size <= .01) continue; const up = 1.9 + 1.5 * r(i, 'up'), sink = .42 + .3 * r(i, 's'), rise = 1 - Math.exp(-a * 5), air = Math.max(0, a - .3) * sink, floor = height(p.x, p.y) + .02, z = Math.max(floor, 1.75 + (up - .4) * rise - air), down = quick || z <= floor + .001, T = down ? (1.75 + (up - .4) - floor) / sink + .3 : a, out = 1.25 * (1 - Math.exp(-T * 1.1)), dir = TAU * r(i, 'd'), x = p.x + 1.6 * (r(i, 'x') - .5) + out * Math.cos(dir) + .10 * Math.sin(T * 3.1 + i) + .06 * T, y = p.y + 1.2 * (r(i, 'y') - .5) + out * .7 * Math.sin(dir) + .10 * Math.cos(T * 2.7 + i), spin = down ? i : i + a * (5 + 5 * r(i, 'v')), side = down ? [Math.cos(i), Math.sin(i), 0] : [Math.cos(spin) * .8, Math.sin(spin * .7), Math.sin(spin) * .8], l = Math.hypot(...side) || 1, e = .027 * size * (1 + .5 * r(i, 'z')), v = down ? [-side[1] / l, side[0] / l, 0] : [-Math.sin(i), Math.cos(i), .5 * Math.cos(spin)]
      B.cap([x - v[0] * e, y - v[1] * e, z - v[2] * e], [x + v[0] * e, y + v[1] * e, z + v[2] * e], e, e, BITS[i % BITS.length], -.12, side.map((c) => c / l)) } }
}
