// The cat. Where she is, how she gets from one place to the next, and how she holds herself. She is the one from Open All Night, a few hundred miles from home.
// All of it follows from the hour, like everything else here. She never turns up somewhere: she gets up, stretches, walks over and takes her time lying down.
// This file knows nothing about the painting it is in. Her places, her ways and her habits are in puss.js.
import { dice } from './people.js'
const { sin, cos, hypot, atan2, PI, floor, abs, min, max, sqrt } = Math, TAU = 2 * PI
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k, ramp = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k) }, off = (a, b) => ((a - b) % TAU + 3 * PI) % TAU - PI, turn = (a, b, k) => a + off(b, a) * k
const h1 = (n) => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s) }, drift = (t, seed) => { const i = floor(t), f = t - i; return mix(h1(i * 1.37 + seed), h1((i + 1) * 1.37 + seed), f * f * (3 - 2 * f)) * 2 - 1 }
const HOUR = 3600, MIN = 60, STROLL = .5

// ---- her ways ----
/** Her places and the ways between them. nodes: { name: [x, y, z] }, links: [[a, b], ...]. Where a link goes up or down by more than a paw's reach she jumps it. ground(x, y): how high the ground is there, if it is not flat between the nodes */
export class Ways {
  constructor(nodes, links, ground = null) { this.nodes = nodes; this.ground = ground; this.near = {}; this.known = new Map(); for (const k in nodes) this.near[k] = []; for (const [a, b] of links) { const d = hypot(...nodes[a].map((v, i) => v - nodes[b][i])); this.near[a].push([b, d]); this.near[b].push([a, d]) } }
  /** the shortest way from a to b: a list of walks (points to pass) and hops (from, to) */
  route(a, b) { const key = a + '>' + b; if (this.known.has(key)) return this.known.get(key); const cost = { [a]: 0 }, back = {}, open = new Set([a]); while (open.size) { let k = null; for (const o of open) if (k === null || cost[o] < cost[k]) k = o; open.delete(k); if (k === b) break; for (const [n, d] of this.near[k]) if (!(cost[k] + d >= cost[n])) { cost[n] = cost[k] + d; back[n] = k; open.add(n) } }
    if (!(b in cost)) throw new Error(`the cat knows no way from ${a} to ${b}`); const names = [b]; while (names[0] !== a) names.unshift(back[names[0]]); const legs = []; for (let i = 1; i < names.length; i++) { const p = this.nodes[names[i - 1]], q = this.nodes[names[i]]; if (abs(p[2] - q[2]) > .3 && hypot(p[0] - q[0], p[1] - q[1]) < 2.2) legs.push({ hop: [p, q] }); else if (legs.at(-1)?.walk) legs.at(-1).walk.push(q); else legs.push({ walk: [p, q] }) }
    this.known.set(key, legs); return legs }
}
const long = (p) => p.reduce((l, q, i) => i ? l + hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0)
const spotOn = (p, d) => { for (let i = 1; i < p.length; i++) { const l = hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d <= l || i === p.length - 1) { const k = l ? clamp(d / l) : 1; return p[i].map((v, j) => mix(p[i - 1][j], v, k)) } d -= l } return p[0] }
/** a cat does not turn on the spot at a corner */
const bent = (p, L, d) => { const r = min(.24, d, L - d), a = spotOn(p, d - r), b = spotOn(p, d), c = spotOn(p, d + r); return b.map((v, i) => (a[i] + v + c[i]) / 3) }

// ---- her day ----
/** What she does on the way, one after the other, in seconds. d: which way she faces before. The further she has to turn, the longer she takes over it */
function trip(legs, slept, d) { const to = (a, b) => atan2(b[1] - a[1], b[0] - a[0]), round = (h, then = h) => { const by = abs(((h - d) % TAU + 3 * PI) % TAU - PI); d = then; return by }, steps = [{ do: 'rise', long: 1.7 }]; if (slept) steps.push({ do: 'stretch', long: 2.4 }); for (const l of legs) { if (l.hop) { const up = l.hop[1][2] - l.hop[0][2]; steps.push({ do: 'aim', long: max(up > 0 ? .5 + .45 * min(1.6, up) : .6, .25 + .5 * round(to(...l.hop))), hop: l.hop }, { do: 'hop', long: .4 + .15 * min(2, abs(up)), hop: l.hop }) } else { const L = long(l.walk); if (L > .02) steps.push({ do: 'walk', long: max(2, L / STROLL + 1), L, path: l.walk, by: max(.9, .5 * round(to(l.walk[0], l.walk[1]), to(l.walk.at(-2), l.walk.at(-1)))) }) } } steps.push({ do: 'sit', long: 3 }); let t = 0, gone = 0; for (const s of steps) { s.at = t; t += s.long; s.before = gone; gone += s.L ?? 0 } return { steps, long: t } }
/** The cat of one painting. ways: her Ways. spots: { name: { f: which way she lies, sit: which way she faces awake (if it differs), nap: how much of the time she sleeps there, or a function that says so for an hour, out: nobody can see her there } }, each with a node of the same name.
    plan(n, tell): her day, by its number, from START o'clock on: pushes [place, hour of the day] in order; she is at home when it begins and has to be back when it ends */
export class Cat {
  constructor({ ways, spots, plan, seed = 'the cat', home = 'home', start = 4, looks = {} }) { Object.assign(this, { ways, spots, plan, home, start, looks: { ...COAT, ...looks }, roll: dice(seed) }); this.days = new Map() }
  forget() { this.days.clear() }
  /** day n: where she is, from when to when, in hours counted on from day to day */
  day(n) { let D = this.days.get(n); if (D) return D; const dawn = n * 24 + this.start; D = [{ k: this.home, a: dawn - 9, b: dawn - 9 }]; const go = (k, h) => { const was = D.at(-1); if (was.k === k) return was.b - n * 24; const a = max(n * 24 + h, was.b + .01), m = trip(this.ways.route(was.k, k), this.asleep(was, a * HOUR) > .5, this.#calm(was, a * HOUR).d); D.push({ k, a, b: a + m.long / HOUR, from: was.k, trip: m }); return D.at(-1).b - n * 24 }
    this.plan(n, go, (...k) => this.roll(n, ...k)); if (D.at(-1).k !== this.home) go(this.home, D.at(-1).b - n * 24 + .2); this.days.set(n, D); if (this.days.size > 12) this.days.delete(this.days.keys().next().value); return D }
  /** 0 awake, 1 asleep. She drops off a while after she has got there, and wakes up slowly */
  asleep(s, t) { let q = this.spots[s.k]?.nap ?? 0; if (q.call) q = q(s.b); if (!q) return 0; const b = floor(t / 900), on = (b) => q === 1 || this.roll('nap', b) < q ? 1 : 0; return ramp(25, 32, t - s.b * HOUR) * mix(on(b - 1), on(b), ramp(0, 6, t - b * 900)) }
  #calm(s, t) { const q = this.spots[s.k], p = this.ways.nodes[s.k], L = this.asleep(s, t); return { x: p[0], y: p[1], z: p[2], d: turn(q.sit ?? q.f, q.f, L), L, S: 1 - L, still: 1 } }
  /** where she is at an hour and how: L lying, S sitting, the rest standing; bow, crouch and air while stretching and hopping; gone: how far she has walked; go: how much she is walking */
  at(all) { const n = floor((all - this.start) / 24), D = this.day(n); let i = D.length - 1; while (i && D[i].a > all) i--; const s = D[i], t = all * HOUR, q = { k: s.k, out: !!this.spots[s.k].out }; if (!s.trip || all >= s.b) return { ...this.#calm(s, t), ...q }
    const was = this.#calm(D[i - 1], s.a * HOUR), u = t - s.a * HOUR, { steps } = s.trip; let j = steps.length - 1; while (j && steps[j].at > u) j--; const now = steps[j], v = u - now.at, k = clamp(v / now.long), e = ramp(0, 1, k), o = { ...was, ...q, out: false, S: 0, L: 0, still: 0, go: 0, gone: now.before }
    // which way she faces when a step begins and ends
    const heads = (x) => { if (!x) return was.d; if (x.do === 'walk') return this.#dir(x, x.L); if (x.hop) return atan2(x.hop[1][1] - x.hop[0][1], x.hop[1][0] - x.hop[0][0]); return null }, before = (() => { for (let q = j - 1; q >= 0; q--) { const h = heads(steps[q]); if (h !== null) return h } return was.d })()
    if (now.do === 'rise') return { ...o, L: was.L * (1 - e), S: was.S * (1 - e) }
    if (now.do === 'stretch') return { ...o, bow: sin(PI * k) ** .7 }
    if (now.do === 'aim') return { ...o, ...at(now.hop[0]), d: turn(before, heads(now), e), crouch: e }
    if (now.do === 'hop') { const [a, b] = now.hop, up = b[2] > a[2], w = mix(k, k * k * (3 - 2 * k), .4), air = sin(PI * k) ** .6; return { ...o, x: mix(a[0], b[0], w), y: mix(a[1], b[1], w), z: mix(a[2], b[2], up ? 1 - (1 - k) ** 2.2 : k ** 2.2) + .12 * sin(PI * k), d: heads(now), air, crouch: 1 - air, pitch: (up ? 1 : -1) * .8 * cos(PI * k * .9) * air } }
    if (now.do === 'walk') { const W = now.long, L = now.L, h0 = this.#dir(now, 0), by = ramp(0, now.by, v), gone = v < 1 ? v * v / 2 : v > W - 1 ? W - 1 - max(0, W - v) ** 2 / 2 : v - .5, d = L * clamp(gone / (W - 1)), p = bent(now.path, L, d), z = (d) => { const p = bent(now.path, L, clamp(d, 0, L)); return this.ways.ground?.(p[0], p[1], p[2]) ?? p[2] }, rise = (z(d + .12) - z(d - .12)) / .24; return { ...o, x: p[0], y: p[1], z: z(d), gone: now.before + d, go: ramp(0, .9, v) * (1 - ramp(W - .9, W, v)), d: turn(before, h0, by) + off(this.#dir(now, d), h0) * by, pitch: Math.atan(rise) } }
    const c = this.#calm(s, s.b * HOUR); return { ...c, ...q, out: false, still: 0, S: e, L: 0, d: turn(before, c.d, e) } }
  #dir(x, d) { const a = bent(x.path, x.L, max(0, d - .07)), b = bent(x.path, x.L, min(x.L, d + .07)); return atan2(b[1] - a[1], b[0] - a[0]) }
  /** draw her at an hour. fur: her Fur. t: the seconds her breath and her tail go by. met: for kit/page/crowd/watch.mjs, where everybody who is out is listed. Gives back where she is, or nothing while nobody can see her */
  draw(fur, all, t, met, here) { const q = this.at(all); fur.begin(here); if (q.out) return null; met?.push({ who: this, x: q.x, y: q.y, z: q.z, k: 1, go: q.go ?? 0, cat: true }); fur.cat(q, this.looks, t, this.looks.k); return q }
  /** when she next gets up to go somewhere, looking from an hour on: [from, to, the place], in hours */
  next(all) { for (let n = floor((all - this.start) / 24), q = 0; q < 4; q++) for (const s of this.day(n + q)) if (s.trip && s.a > all) return [s.a, s.b, s.k]; return null }
}
const at = ([x, y, z]) => ({ x, y, z })

// ---- what she looks like ----
/** a color as the light wants it */
export const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4 })
/** k: how large, beside a cat in the street. She is painted a little larger than life, as anything small is */
export const COAT = { k: 1.15, fur: lin('#9a7455'), dark: lin('#70513e'), pale: lin('#cfc8ba'), nose: lin('#a06a5f'), eye: lin('#b9a23c') }
// hips, chest, head, front paws, hind paws, three bits of tail; then how wide and how deep the body is. Left, up, forward, in metres
const P = {
  stand: [[0, .215, -.125], [0, .22, .085], [0, .305, .18], [.036, 0, .095], [.042, 0, -.125], [0, .265, -.25], [.01, .36, -.31], [.03, .45, -.29], .06, .07],
  sit: [[0, .09, -.055], [0, .185, .03], [0, .3, .055], [.03, 0, .085], [.064, 0, .035], [.06, .03, -.15], [.14, .025, -.08], [.15, .02, .03], .085, .088],
  lie: [[-.012, .068, -.082], [-.006, .066, .042], [.07, .062, .118], [.05, 0, .07], [.085, 0, -.03], [.045, .03, -.18], [.13, .024, -.12], [.15, .022, .0], .088, .078],
  bow: [[0, .21, -.13], [0, .1, .1], [0, .16, .2], [.04, 0, .25], [.045, 0, -.14], [0, .3, -.24], [.01, .41, -.25], [.03, .48, -.2], .07, .075],
  crouch: [[0, .12, -.1], [0, .125, .08], [0, .215, .17], [.038, 0, .1], [.05, 0, -.08], [.05, .09, -.21], [.13, .05, -.25], [.21, .04, -.22], .078, .078],
  air: [[0, .18, -.14], [0, .21, .1], [0, .27, .205], [.03, .07, .25], [.036, .05, -.3], [0, .2, -.27], [0, .22, -.39], [0, .26, -.49], .068, .07] }
/** a paw on its way: on the ground it stays where it is while she passes over it. u: how far through a step, 0 to 1 */
const paw = (u, far) => { const D = .64; u -= floor(u); if (u < D) return [far * (D / 2 - u), 0]; const v = (u - D) / (1 - D), e = v * v * (3 - 2 * v), m = -far * (1 - D); return [far * D * (e - .5) + v * (1 - v) * (1 - v) * m - v * v * (1 - v) * m, sin(PI * v)] }
/** How she holds herself, as a few round bones in her own space: left, up, forward from the spot she stands on, in metres. fur.js draws one skin around them. k: how softly a bone melts into the rest; u0, u1: where it lies along her stripes; kind: 0 trunk, 1 leg, 2 tail, 3 head, 4 ear, 5 only there for the shape; w0, w1: how white its ends are */
export function shape(q, t) {
  const { L = 0, S = 0, bow = 0, crouch = 0, air = 0, go = 0, gone = 0 } = q, rest = clamp(1 - L - S), pose = [[P.lie, L], [P.sit, S], [P.air, rest * air], [P.crouch, rest * (1 - air) * crouch], [P.bow, rest * (1 - air) * (1 - crouch) * bow], [P.stand, rest * (1 - air) * (1 - crouch) * (1 - bow)]]
  const [hip, chest, head, fore, hind, t1, t2, t3, wide, deep] = P.stand.map((v, j) => Array.isArray(v) ? [0, 1, 2].map((x) => pose.reduce((a, [p, k]) => a + p[j][x] * k, 0)) : pose.reduce((a, [p, k]) => a + p[j] * k, 0)), add = (a, b, m = 1) => a.map((v, i) => v + b[i] * m), unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l) }
  const far = .36, ph = gone / far, br = 1 + .025 * sin(t * 1.6) * (1 - go), bob = .006 * sin(ph * 4 * PI) * go, parts = [], put = (a, b, ra, rb, k, kind, more) => parts.push({ a, b, ra, rb, k, kind, ...more }); hip[1] += bob; chest[1] -= bob
  // the trunk: shoulders, a finer waist, a fuller seat. Her shoulder blades slide as she walks
  const d = add(chest, hip, -1), dl = hypot(d[1], hypot(d[0], d[2])), back = [-d[0] * d[1] / dl / hypot(d[0], d[2]), hypot(d[0], d[2]) / dl, -d[2] * d[1] / dl / hypot(d[0], d[2])], flat = clamp(deep / wide, .75, 1), R = wide * br, waist = add(add(hip, d, .5), back, .006 - .01 * rest), trunk = { flat, axis: back }
  put(add(hip, d, -.02), waist, R * .98, R * (.86 + .12 * L), .05, 0, { ...trunk, u0: 0, u1: .5 }); put(waist, add(hip, d, 1.02), R * (.86 + .12 * L), R * .95, .045, 0, { ...trunk, u0: .5, u1: 1, w1: 1 }); const seat = add(hip, [0, -.004, .004]); put(seat, add(seat, d, .05), R * (1.02 + .05 * S), R * (1.02 + .05 * S), .04, 5)
  // the legs, in the order cats move them: hind left, fore left, hind right, fore right. A hind leg has its knee in front and its heel behind
  for (const [x, hindleg, off] of [[1, 1, 0], [1, 0, .25], [-1, 1, .5], [-1, 0, .75]]) { const r = hindleg ? hind : fore, [z, up] = paw(ph + off, far), lift = .045 * up * go, to = [r[0] * x, r[1] + .0155 + lift, r[2] + z * go], toe = add(to, [x * .002, -.001 - lift * .25, .021])
    if (hindleg) { const top = add(hip, [x * .034, -.012, -.002]), fold = clamp(1 - (top[1] - to[1]) / .19), knee = add(mix3(top, to, .46), [x * (.01 + .014 * S), .006 - .02 * S, .034 + .045 * fold]), heel = add(mix3(knee, to, .62), [0, .012 * (1 - fold), -.036 - .02 * fold]); put(top, knee, .043, .027, .035, 1, { u0: 0, u1: .3 }); put(knee, heel, .025, .0155, .022, 1, { u0: .3, u1: .6 }); put(heel, to, .0148, .0142, .012, 1, { u0: .6, u1: .9, w0: .1, w1: 1 }) }
    else { const swing = .018 * sin((ph + off) * TAU) * go, top = add(chest, [x * .033, -.012 + .006 * sin((ph + off) * TAU) * go, .004 + swing]), elbow = add(mix3(top, to, .46), [x * .003, 0, (-.018 - .02 * lift / .045) * (1 - .6 * L)]); put(top, elbow, .032, .0195, .035, 1, { u0: 0, u1: .4 }); put(elbow, to, .0185, .0140, .014, 1, { u0: .4, u1: .9, w0: 0, w1: 1 }) }
    put(to, toe, .0158, .0165, .010, 1, { u0: .9, u1: 1, w0: 1, w1: 1 }) }
  // the head: it turns to look at things, and nods a little as she goes
  const look = (S * .55 + rest * .18 * (1 - air)) * drift(t / 9, 3.1) + .95 * L, dip = (.12 * S + .3 * L) * 1, nod = .005 * sin(ph * 4 * PI + 1) * go, c = cos(look), s = sin(look), cd = cos(dip), sd = sin(dip), at = add(head, [0, nod, 0]), side = [c, 0, -s], to = [s * cd, -sd, c * cd], up = [s * sd, cd, c * sd], H = (u, h, f) => at.map((v, i) => v + side[i] * u + up[i] * h + to[i] * f)
  put(add(chest, add([0, 0, 0], back, .004)), H(0, -.012, -.022), .049, .037, .045, 0, { u0: 1, u1: 1.3, w0: 1, w1: .9 })
  put(H(0, .004, -.010), H(0, .001, .010), .0475, .0455, .022, 3); put(H(-.019, -.014, .018), H(.019, -.014, .018), .0265, .0265, .018, 3); put(H(-.0065, -.0185, .041), H(.0065, -.0185, .041), .0165, .0165, .014, 3, { w0: 1, w1: 1 })
  for (const e of [1, -1]) put(H(e * .0285, .033, -.006), H(e * .0375, .080, -.012), .0215, .0035, .008, 4, { flat: .5, axis: to })
  // and a tail with a mind of its own, in one long bend
  const tw = .045 * sin(t * .9) + .04 * drift(t / 3, 9.7), b0 = add(hip, [0, .012, -.045]), T = [b0, t1, add(t2, [tw * (.3 + .7 * L + .3 * S) * .5, 0, 0]), add(t3, [tw, .2 * abs(tw) * rest, 0])], along = (m) => { const n = 3 * m, i = min(2, floor(n)), f = n - i, a = T[max(0, i - 1)], b = T[i], e = T[i + 1], g = T[min(3, i + 2)]; return b.map((v, j) => v + .5 * f * (e[j] - a[j] + f * (2 * a[j] - 5 * v + 4 * e[j] - g[j] + f * (3 * (v - e[j]) + g[j] - a[j])))) }
  for (let i = 0; i < 6; i++) { const a = along(i / 6), b = along((i + 1) / 6); a[1] = max(a[1], .013); b[1] = max(b[1], .013); put(a, b, .0165 - .001 * i, .0155 - .001 * i, i ? .006 : .03, 2, { u0: i / 6, u1: (i + 1) / 6 }) }
  // she tips with the slope she is on, and with the jump she is in
  if (q.pitch) { const cp = cos(q.pitch), sp = sin(q.pitch), lift = air ? .17 : 0, tip = (v, l = lift) => [v[0], l + (v[1] - l) * cp + v[2] * sp, v[2] * cp - (v[1] - l) * sp]; for (const p of parts) { p.a = tip(p.a); p.b = tip(p.b); if (p.axis) p.axis = tip(p.axis, 0) } at.splice(0, 3, ...tip(at)); for (const v of [side, to, up, back]) v.splice(0, 3, ...tip(v, 0)) }
  return { parts, head: { at, side, up, to }, lid: (1 - ramp(.3, .8, L)) * ((t + 1.7) % 4.3 < .14 ? .1 : 1), back, bib: unit([0, -.45 + .25 * S, .8]) }
}
const mix3 = (a, b, m) => a.map((v, i) => mix(v, b[i], m))
