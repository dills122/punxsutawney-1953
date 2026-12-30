// How somebody holds themselves: no two people walk or wait alike. It all follows from who they are and from the clock.
const { sin, cos, floor, min, max, abs, hypot, PI } = Math, frac = (v) => v - floor(v), clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (t) => t * t * (3 - 2 * t), ramp = (a, b, v) => ease(clamp((v - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]
const hash = (a, b = 0) => frac(sin(a * 127.1 + b * 311.7 + 11.7) * 43758.5453)
/** smooth wandering between -1 and 1 */
export const wander = (seed, t) => { const i = floor(t); return mix(hash(i, seed), hash(i + 1, seed), ease(t - i)) * 2 - 1 }

// What hands do while somebody stands. Places are to the left, up and forward, for somebody 1.79 m tall; `hips`: carried by the hips and not by the chest; pole: where the elbow points (forward, outward, up); curl: how far the fingers are closed
const POSES = {
  hang: {},
  pocket: { r: { at: [-.172, .868, .045], hips: 1, pole: [-.86, .48, -.10], curl: .45 } },
  pockets: { r: { at: [-.172, .868, .045], hips: 1, pole: [-.86, .48, -.10], curl: .45 }, l: { at: [.172, .868, .045], hips: 1, pole: [-.86, .48, -.10], curl: .45 } },
  behind: { r: { at: [-.030, .855, -.200], hips: 1, pole: [-.62, .78, 0], curl: .7 }, l: { at: [.034, .880, -.185], hips: 1, pole: [-.62, .78, 0], curl: .6 } },
  folded: { r: { at: [.085, 1.175, .205], pole: [-.10, .72, -.68], curl: .45 }, l: { at: [-.075, 1.120, .235], pole: [-.10, .72, -.68], curl: .45 } },
  clasped: { r: { at: [-.030, .945, .215], pole: [-.55, .74, -.30], curl: .7 }, l: { at: [.022, .925, .230], pole: [-.55, .74, -.30], curl: .6 } },
  purse: { r: { at: [-.030, .985, .235], pole: [-.55, .74, -.30], curl: .8 }, l: { at: [.030, .975, .240], pole: [-.55, .74, -.30], curl: .95 } },
  hip: { r: { at: [-.178, .975, .030], hips: 1, pole: [-.50, .80, -.34], curl: .5 } },
  elbow: { r: { at: [.150, 1.035, .165], pole: [-.30, .60, -.72], curl: .7 } },
  chin: { r: { at: [-.035, 1.395, .175], pole: [.10, .40, -.90], curl: .8 }, l: { at: [-.080, 1.125, .205], pole: [-.10, .72, -.68], curl: .5 } }
}
const other = (p) => { const f = (q) => q && { ...q, at: [-q.at[0], q.at[1], q.at[2]] }; return { r: f(p.l), l: f(p.r) } }
for (const k of ['pocket', 'folded', 'hip', 'elbow']) POSES[k + '_'] = other(POSES[k])

const known = new WeakMap()
/** one person's own way: the same every day */
export function manner(w) {
  let m = known.get(w); if (m) return m
  const k = w.k ?? 1, hair = w.hair ?? [0, 0, 0], seed = frac(sin(k * 917 + (w.top?.[0] ?? 0) * 77 + hair[1] * 331 + (w.skin?.[2] ?? 0) * 59) * 4137.13) * 97, r = (i) => hash(seed, i), lady = !!w.skirt, kid = k < .84, hi = max(...hair), old = !kid && hi > .2 && hi - min(...hair) < .06
  m = { seed, old, kid, lady,
    swing: (kid ? 1.2 : old ? .72 : 1) * (.74 + .46 * r(1)), uneven: (r(2) - .5) * .5, bias: .005 - .06 * r(3), flex: (lady ? .20 : .15) + .15 * r(4), out: .02 * r(5),
    wide: kid ? .058 : lady ? .042 + .012 * r(6) : old ? .074 : .054 + .016 * r(6), toe: kid ? .06 : lady ? .05 + .07 * r(7) : .08 + .16 * r(7), stand: kid ? .072 : lady ? .062 + .016 * r(8) : .082 + .024 * r(8),
    list: kid ? .05 : lady ? .078 + .030 * r(9) : .046 + .026 * r(9), turn: kid ? .11 : lady ? .125 : .085 + .03 * r(10), chest: (old ? .07 : .095) + .05 * r(11), sway: lady ? .024 : .026 + .008 * r(12),
    bow: old ? .11 + .10 * r(13) : kid ? .0 : lady ? .0 + .035 * r(13) : .02 + .075 * r(13), neck: old ? .34 + .14 * r(14) : lady ? .12 + .12 * r(14) : kid ? .1 : .17 + .15 * r(14), nod: (r(15) - .35) * .13, tilt: (r(16) - .5) * .09, sag: old ? .02 : .012 * r(17), every: 13 + 17 * r(18) }
  // what this one does with their hands while waiting: a few habits each, most of them quiet
  const free = lady ? (w.bag ? ['purse', 'purse', 'hang', 'purse', 'hang'] : ['clasped', 'elbow', 'hang', 'folded', 'elbow_', 'clasped', 'hip', 'hang']) : kid ? ['hang', 'behind', 'hang', 'clasped', 'hang'] : old ? ['behind', 'behind', 'pocket', 'hang', 'clasped', 'pockets'] : ['pocket', 'pocket_', 'hang', 'pockets', 'folded', 'hip', 'hang', 'pocket', 'folded_', 'behind']
  m.habits = [0, 1, 2].map((i) => free[floor(r(20 + i) * free.length)])
  // and some stroll with a hand in a pocket, or old gentlemen with their hands behind them
  const q = r(30); m.stroll = lady || kid ? null : old && q < .42 ? 'behind' : q < .15 ? 'pocket' : q < .27 ? 'pocket_' : q < .32 ? 'pockets' : null
  known.set(w, m); return m
}
/** the pose of the hands at a moment: from which, to which, and how far along */
export function pose(m, t) { const u = t / m.every + m.seed, n = floor(u), of = (i) => m.habits[floor(hash(i, m.seed + 3) * 3)]; return { from: POSES[of(n - 1)], to: POSES[of(n)], k: ramp(0, 1.5 / m.every, u - n) } }
export const strolling = (m) => m.stroll ? POSES[m.stroll] : null
/** which leg somebody stands on: 1 the left, -1 the right. They change over now and then */
export const leg = (m, t) => hash(floor(t / (m.every * .83) + m.seed * 1.7), m.seed) > .5 ? 1 : -1

// Talk. Hands say half of it: open, count, wave a thing away, point down the street, rest on the chest. Places as above, for the right hand
const SAY = [[-.20, 1.09, .33], [-.24, 1.20, .30], [-.17, 1.14, .37], [-.40, 1.17, .24], [-.05, 1.25, .19], [-.27, 1.04, .30], [-.15, 1.29, .30], [-.33, 1.27, .20], [-.19, 1.02, .28]], REST = [-.235, .88, .05]
/** what the hands and the head do while somebody talks. seed: who; say: 0 to 1, how much they are the one talking. Gives hands (null where they are at rest), nod, tilt and lean */
export function speech(seed, t, say, { right = true, left = true } = {}) {
  const T = 1.05 + .5 * hash(seed, 1), u = t / T + seed, n = floor(u), f = u - n, of = (i, side) => { const q = hash(i, seed + side * 7.7), two = hash(i, seed + 5.1) < .34, main = hash(floor(i / 5), seed + 2.2) < (right ? left ? .68 : 1 : 0) ? 1 : -1; if (q < .16 || !two && main !== side) return REST; const s = SAY[floor(hash(i, seed + 9 + (two ? 0 : side)) * SAY.length)]; return s }
  const hand = (side) => { const a = of(n - 1, side), b = of(n, side), x = ramp(0, .62, f), beat = .022 * sin(PI * clamp((f - .5) / .5)) * (b === REST ? 0 : 1), p = mix3(a, b, x); return [mix(REST[0], p[0], say) * side, mix(REST[1], p[1] - beat * say, say), mix(REST[2], p[2] + beat * say, say)] }
  const r = right ? hand(1) : null, l = left ? hand(-1) : null, up = (h) => h && hypot(abs(h[0]) - .235, h[1] - .88, h[2] - .05) > .012 ? h : null
  return { r: up(r), l: up(l), nod: .13 * wander(seed + 4, t * 1.7) * say, tilt: .10 * wander(seed + 6, t * .8) * say, lean: .05 * wander(seed + 8, t * .5) * say, twist: .15 * wander(seed + 2, t * .7) * say } }
/** listening: now and then a few small nods, one after another */
export const agree = (seed, t) => { const u = t / 3.7 + seed, n = floor(u), f = (u - n) * 3.7; return hash(n, seed) < .6 ? .11 * sin(PI * clamp(f / 1.5)) * (.5 - .5 * cos(2 * PI * f / .5)) : 0 }
/** who has the word among n people: 0 to n - 1, and how fully */
export function word(seed, t, n) { const T = 3.4 + 2.2 * hash(seed, 3), u = t / T + seed, i = floor(u), f = (u - i) * T, who = (i) => { const a = floor(hash(i, seed) * n), b = floor(hash(i - 1, seed) * n); return a === b ? (a + (hash(i, seed + 1) < .7 ? 1 : 0)) % n : a }; return (j) => max(who(i) === j ? ramp(0, .7, f) : 0, who(i - 1) === j ? 1 - ramp(-.1, .7, f) : 0) }
/** something was funny: 0 to 1. Everybody in the talk laughs at the same time */
export const laugh = (seed, t) => { const u = t / 9.5 + seed, n = floor(u), f = (u - n) * 9.5; return hash(n, seed + 6.6) < .38 ? ramp(2, 2.3, f) * (1 - ramp(3.1, 4.2, f)) : 0 }
/** looking about: the eyes settle on one thing for a while, then go to the next. -1 to 1, right to left. `slow` has to stay the same for somebody: it stretches the clock itself */
export const glance = (seed, t, slow = 1) => { const T = (1.9 + 2.3 * hash(seed, 12)) * slow, u = t / T + seed, n = floor(u), f = (u - n) * T, of = (i) => { const q = hash(i, seed + 13) * 2 - 1; return hash(i, seed + 14) < .35 ? .12 * q : q }; return mix(of(n - 1), of(n), ramp(0, .38 + .2 * abs(of(n) - of(n - 1)), f)) }
