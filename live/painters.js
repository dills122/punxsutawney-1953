// Al and Pete at work, three floors up: over the roof in the morning, down on a plank that hangs from two ropes, strip by strip along the wall, lunch with their legs over the edge, and home.
// wall.js knows which days, and how far the paint has come; this puts the two of them right where the wet paint ends. It all follows from the clock.
import { EPOCH, DAWN, HOUR, DAY, dayAt } from './book.js'
import { WALL, ADS, adOf, UP, ON, NOON, BACK, SECOND, shift, wallAt, strip, worked } from './wall.js'
import { person, lin } from './figures.js'
import { drift, turn } from './cast.js'
import { over } from './regulars.js'
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k), ramp = (a, b, v) => ease(clamp((v - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k, mixv = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), frac = (v) => v - Math.floor(v)
const WOOD = lin('#8a7452'), EDGE = lin('#5f4e36'), ROPE = lin('#b8a680'), IRON = [.05, .05, .055], TIN = lin('#8a8c8e'), PAIL = lin('#4a5058'), HANDLE = lin('#a87a44'), HAIR = lin('#3a2a1c'), WHITEWASH = lin('#cfcabb'), CHALK = lin('#e8e4d8'), SKETCH = lin('#d9cda8'), BREAD = lin('#caa878')
// the plank: where it hangs to work and where it hangs overnight, how far out from the wall; its two ends, and the two ropes. ROOF: behind the parapet
const DECK = 9.45, TOP = 11.86, MID = -10.13, END = [18.55, 8.0], HANG = [17.1, 9.2], OUT = -9.96, ROOF = 11.25, HEAD = 13.92
const x = (u) => WALL.x - u, HOIST = 34, DOWN = 74
const MEN = { al: { board: 16.68, seat: 13.62, way: [[16, -20.2], [17.25, -19.3], [17.3, -17], [16.68, -11.6]], q: 3, rope: 0 }, pete: { board: 9.64, seat: 12.62, way: [[15.4, -19.9], [14, -19.2], [13.7, -17], [9.64, -11.6]], q: 41, rope: 1 } }
for (const m of Object.values(MEN)) { let s = 0; m.len = m.way.map((p, i) => s += i ? Math.hypot(p[0] - m.way[i - 1][0], p[1] - m.way[i - 1][1]) : 0) }
const CARE = .84 // on a plank they walk a little slower than on the street
const ropeD_ = (M) => M.rope ? Math.PI : 0
const PACE = .74, WALK = 19 // seconds that the slower one needs over the roof
/** how long they need, in hours, from the last stroke to the shop door */
export const LEAVE = (last) => (WALK + DOWN + 35 + (last ? HOIST + 4 : 0) + 45) * SECOND
// over the parapet: a box to step on, the coping, the plank
const floorAt = (deck) => (_, y) => y < -11.2 ? ROOF : y < -10.98 ? ROOF + .36 : y < -10.42 ? 11.99 : deck, rise = (y, deck) => ROOF + .36 * ramp(-11.5, -11.15, y) + (11.99 - ROOF - .36) * ramp(-11.18, -10.86, y) + (deck - 11.99) * ramp(-10.62, -10.25, y)

/** the day of the two as seconds: a after they come up on the roof, b after they stop for the day */
function clockOf(ms) { const n = dayAt(ms), S = shift(n), h = (ms - EPOCH - n * DAY) / HOUR + DAWN; return S && { S, n, h, a: (h - UP) / SECOND, b: (h - S.quit) / SECOND, lunch: S.quit > BACK + .1 && h >= NOON && h < BACK, noon: (h - NOON) / SECOND, back: (BACK - h) / SECOND, board: S.first ? HOIST + WALK + 3 : WALK } }
/** the plank: how high it hangs, y of its middle, and how far it has been let out over the edge. null: put away */
export function plank(ms) {
  const W = wallAt(ms), C = clockOf(ms); if (!W.busy && !(C && C.b >= -1)) return null; let out = 1, z = TOP; if (!C && ms < EPOCH + W.J.from * DAY + (UP - DAWN) * HOUR) return null
  if (C) { const { S, a, b, board } = C; const lift = b > 0 ? S.last ? HOIST + 30.3 + DOWN - b : 99 : S.first ? a - WALK : 99; out = clamp((lift - 3.4) / (HOIST - 4)); if (out <= 0) return null; const d = a - board - 12, u = b - 14.3; z = b > 0 ? mix(DECK, TOP, glide(u / DOWN)) : mix(TOP, DECK, glide(d / DOWN)) }
  return { out, z: out < 1 ? 11.34 + 1.02 * ramp(0, .42, out) - (12.36 - TOP) * ramp(.74, 1, out) : z, y: mix(-12.1, MID, ramp(.3, .8, out)) } }
const glide = (k) => { k = clamp(k); const e = .06; return k < e ? k * k / (2 * e * (1 - e)) : k > 1 - e ? 1 - (1 - k) ** 2 / (2 * e * (1 - e)) : (k - e / 2) / (1 - e) } // evenly, but softly at both ends

// he stands a step to the left of the strip he is painting: the brush is in his right hand
// where their halves meet they keep out of each other's way
const spotOf = (u, who) => clamp(x(u) + (who === 'pete' ? .43 - .26 * ramp(6.6, 5.6, u) : .43 + .14 * ramp(4.2, 5.3, u)), END[1] + .3, END[0] - .2)
/** one of them at a moment: where, which way, and what the hands are at; null while nobody can see him */
export function man(who, ms, t) {
  const C = clockOf(ms); if (!C) return null; const M = MEN[who], { S, a, b, board } = C, deck = plank(ms), D = deck?.z ?? TOP, done = b >= 0, south = -Math.PI / 2, o = { who, x: M.board, y: MID, z: D, d: south, walked: 0, go: 0, deck: D, on: true, pot: 0, pail: 0, act: 'work' }
  // over the roof: there in the morning, back at the end
  const step = 7, gone = b - DOWN - 19.3 - (S.last ? HOIST + 12 : step + 1), tin = (done ? S.last : S.first) ? 1 : 0 , roof = (s) => { const L = M.len, l = L.at(-1); s = clamp(s, 0, l); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const [p, q] = [M.way[i - 1], M.way[i]], k = (s - L[i - 1]) / (L[i] - L[i - 1]), to = Math.atan2(q[1] - p[1], q[0] - p[0]), next = M.way[i + 1], on = next ? Math.atan2(next[1] - q[1], next[0] - q[0]) : to; return { x: mix(p[0], q[0], k), y: mix(p[1], q[1], k), d: turn(to, on, ramp(L[i] - .5, L[i] + .001, s)) } }
  if (a < 0 || gone > M.len.at(-1) / PACE + 1) return null
  const edge = (u) => { /* u from 0, on the roof, to 1, on the plank */ const y = mix(-11.6, MID, u); return { ...o, x: M.board, y, z: rise(y, D), d: Math.PI / 2, walked: 1.5 * u, go: Math.sin(Math.PI * clamp(u)) * .55, floor: floorAt(D), on: false, pail: 1, tin, act: 'over' } }
  if (!done && a < board) { const s = PACE * a, l = M.len.at(-1), p = roof(s), stop = ramp(l - .7, l, s), e = { ...o, ...p, z: ROOF, d: p.d, walked: Math.min(s, l), go: s < l ? ramp(0, .5, s) * (1 - .6 * stop) : 0, floor: () => ROOF, on: false, pail: 1, tin, act: 'roof' }; if (S.first && a >= WALK) return haul({ ...e, d: turn(p.d, Math.PI / 2, ramp(0, 1.8, a - WALK)) }, deck, M, a - WALK); return e }
  if (!done && a < board + step + 1) return { ...edge(ease(clamp((a - board) / step))), d: S.first ? Math.PI / 2 : turn(roof(99).d, Math.PI / 2, ramp(0, 1.6, a - board)) }
  if (done && gone >= -.5) { const l = M.len.at(-1), s = clamp(PACE * Math.max(0, gone), 0, l), p = roof(l - s); return { ...o, x: p.x, y: p.y, z: ROOF, d: turn(S.last ? Math.PI / 2 : -Math.PI / 2, p.d + Math.PI, ramp(-.5, 1.6, gone)), walked: s, go: ramp(0, .6, gone), floor: () => ROOF, on: false, pail: 1, tin, act: 'roof' } }
  if (done && b > DOWN + 18.8) { const q = b - DOWN - 19.3, e = { ...edge(1 - ease(clamp(q / step))), d: turn(Math.PI / 2, -Math.PI / 2, ramp(-.5, 1, q)) }; e.walked = 1.5 - e.walked; if (q > step && S.last) return haul({ ...e, x: M.board, y: -11.6, z: ROOF, floor: () => ROOF, d: turn(-Math.PI / 2, Math.PI / 2, ramp(step, step + 1.6, q)), go: 0 }, deck, M, HOIST + 4 - (q - step)); return e }
  // up and down: hand over hand on the rope
  const ropeD = ropeD_(M), to = (k) => turn(ropeD, Math.PI / 2, clamp(k * 2)) + (M.rope ? -1 : 1) * Math.PI / 2 * clamp(k * 2 - 1), off = a - board - step - 1
  if (!done && off < DOWN + 6) return { ...o, d: turn(Math.PI / 2, ropeD, ramp(1.8, 3.3, off)), pail: 1 - ramp(.2, 2.4, off), tin: tin * (1 - ramp(.2, 2.4, off)), rope: ramp(3, 4.2, off) * (1 - ramp(DOWN + 4.4, DOWN + 5.9, off)), run: D, act: 'rope' }
  if (done && b > 12.8) { const q = b - 12.8, up = ramp(DOWN + 3.7, DOWN + 5.9, q); return { ...o, d: turn(ropeD, Math.PI / 2, ramp(DOWN + 2.8, DOWN + 4.2, q)), rope: ramp(.1, 1.3, q) * (1 - ramp(DOWN + 1.8, DOWN + 3.1, q)), pail: up, tin: tin * up, run: D, act: 'rope' } }
  // at the wall. hold: from picking the pot up until setting it down again
  const at = (hours) => { const s = strip(who, clamp(hours, 0, 1e9)); return spotOf(s.mid, who) }, spot = (X, d = south) => ({ x: X, y: MID, d }), go = (A, B, u) => { const l = Math.abs(A.x - B.x); if (l > 1.8) { const o = over(A, B, u * CARE); return { ...o, T: o.T / CARE } } const k = ramp(0, Math.max(.8, l / .27), u); return { x: mix(A.x, B.x, k), y: MID, d: turn(A.d, B.d, k), walked: 0, go: 0, T: l / .27 } }
  const start = S.before, end = S.before + worked(S.quit), here = S.before + worked(Math.min(C.h, S.quit)), noonAt = at(S.before + worked(NOON))
  if (done) { const p = go(spot(at(end - 1e-6)), spot(M.board, to(1)), b); return { ...o, ...p, d: b > 11.1 ? to(1 - ramp(11.1, 12.75, b)) : p.d, pot: 1 - ramp(8.8, 11.4, b), act: 'work' } }
  if (C.lunch) { const A = spot(noonAt), Z = spot(M.seat, Math.PI / 2), in_ = go(A, Z, C.noon - 1), T = in_.T, leaving = C.back < T + 4, p = leaving ? go(Z, A, T + .6 - C.back) : in_, sit = leaving ? 0 : ramp(T + 3.4, T + 6.4, C.noon) * ramp(T + 4.2, T + 7.2, C.back), pot = leaving ? ramp(T + 3, T + .8, C.back) : 1 - ramp(T + 1.2, T + 3.3, C.noon); return { ...o, ...p, sit, pot, pack: 1, act: sit > .3 ? 'lunch' : 'work', eats: sit > .98 ? Math.min(C.noon - T - 9, C.back - T - 20) : 0 } }
  if (C.h < ON) { const p = go(spot(M.board, to(1)), spot(at(start)), off - DOWN - 9.8); return { ...o, ...p, d: off < DOWN + 8 ? to(ramp(DOWN + 6, DOWN + 7.8, off)) : p.d, pot: ramp(DOWN + 7.4, DOWN + 9.5, off), act: 'work' } }
  const s = strip(who, here), since = s.since / SECOND, was = s.was && here - s.since > start && !(C.h > BACK && since > (C.h - BACK) / SECOND) ? spot(spotOf((s.was.a + s.was.b) / 2, who)) : null, p = was ? go(was, spot(at(here)), since) : { ...spot(at(here)), walked: 0, go: 0, T: 0 }
  // the brush comes out of the pot, a few seconds after the walk it is on the wall, and before the next strip or a break it is off again. v: 0 with the brush in the pot, 1 with it in hand
  const since_ = (C.h - (C.h < BACK ? ON : BACK)) / SECOND, till = ((C.h < NOON ? Math.min(NOON, S.quit) : S.quit) - C.h) / SECOND, v = Math.min(ramp(0, 2.4, since_), ramp(0, 2.4, till)), on = Math.min(ramp(p.T + .2, p.T + 1.5, since), ramp(.1, 1.5, s.left / SECOND), ramp(2.4, 3.9, since_), ramp(2.4, 3.9, till))
  return { ...o, ...p, pot: 1, paint: { s, on, v }, act: 'work' }
}
// lifting the plank over the parapet, and back: pail and pot down on the roof, first the iron arm, then both hands on the plank as long as it is near
function haul(e, deck, M, u) { const out = deck?.out ?? 0, y = deck?.y ?? -12.1, X = M.board, k = ramp(2.2, 3.5, u) * (1 - ramp(-11.1, -10.75, y)), iron = 1 - ramp(.40, .52, out), top = HEAD - (1 - ramp(0, .5, out)) * 2.7, D = [HANG[M.rope], -11.32, clamp(top - .25, ROOF + .55, ROOF + 1.35)], on = (s) => mixv([X + s * .24, Math.min(y - .1, -11), (deck?.z ?? ROOF) + .02], [D[0], D[1], D[2] + s * (M.rope ? -.12 : .12)], iron), v = 1 - ramp(.2, 2.3, u) * (1 - ramp(.80, .92, out))
  return { ...e, pail: v, tin: v, low: true, reach: { l: on(-1), r: on(1), k }, act: 'haul' } }
// setting something down, or picking it up: v is 1 with the thing in the hand, 0 without; half way the hand is down where it stands
const lift = (v, down, carry, rest) => v >= .5 ? mixv(down, carry, ease(2 * v - 1)) : mixv(down, rest, ease(1 - 2 * v))

export class Painters {
  /** what goes under their feet: beams, ropes, plank */
  #stage(B, p, t, ads) { const { z, y, out } = p, far = (1 - ramp(0, .5, out)) * .7, low = (1 - ramp(0, .5, out)) * 2.7, side = [0, 1, 0]
    B.cap([END[0], y, z - .012], [END[1], y, z - .012], .175, .175, WOOD, -.12, side); for (const e of [-.15, .15]) B.cap([END[0], y + e, z - .045], [END[1], y + e, z - .045], .028, .028, EDGE); for (const X of [END[0] - .02, 15.6, 13.2, 10.8, END[1] + .02]) B.cap([X, y - .17, z - .055], [X, y + .17, z - .055], .025, .025, EDGE)
    for (const X of HANG) { /* an iron davit, bolted down behind the parapet: up and over in a bow */ const top_ = HEAD - low, bow = [[-11.32, ROOF - low], [-11.32, 13.1 - low], [-11.27, 13.42 - low], [-11.1, 13.68 - low], [-10.82, 13.84 - low], [-10.45, 13.91 - low], [OUT, top_]].map(([y, z]) => [X, y - far, z]), tip = bow.at(-1), ring = [X, mix(y, OUT, ramp(.6, 1, out)), z + .36]; for (let i = 1; i < bow.length; i++) B.cap(bow[i - 1], bow[i], .030, .030, IRON); B.cap([X, -11.32 - far, 12.7 - low], [X, -12.5 - far, ROOF - low], .018, .018, IRON); for (const e of [-.19, .19]) B.cap(ring, [X, y + e, z - .05], .011, .011, IRON); B.cap([X, y - .19, z - .10], [X, y + .19, z - .10], .016, .016, IRON)
      if (out > .8) { const top = [tip[0], tip[1], tip[2] - .13]; B.cap([tip[0], tip[1], tip[2] - .16], [tip[0], tip[1], tip[2] - .05], .045, .045, IRON, .5, [1, 0, 0]); if (ring[2] < top[2] - .05) { for (const e of [-.02, .02]) B.cap([top[0] + e, top[1], top[2]], [ring[0] + e, ring[1], ring[2]], .011, .011, ROPE); B.cap([ring[0], ring[1], ring[2] - .02], [ring[0], ring[1], ring[2] + .08], .04, .04, IRON, .5, [1, 0, 0]) }
        // the loose end lies coiled at the end of the plank: the lower they hang, the less of it
        const E = X > 13 ? X + .55 : X - .55; for (let i = 0; i < 4; i++) B.cap([E, y, z + .012 + i * .022], [E, y, z + .024 + i * .022], .13 - .012 * i, .13 - .012 * i, i % 2 ? ROPE : ROPE.map((v) => v * .75), -1) } } }
  // a pot of paint by its handle, with the brush standing in it if nobody has it in hand
  #pot(B, [X, Y, Z], paint, brush) { B.cap([X, Y, Z], [X, Y, Z + .155], .078, .083, TIN, -1); B.cap([X, Y, Z + .150], [X, Y, Z + .160], .071, .071, paint, -1); B.cap([X - .078, Y, Z + .15], [X, Y, Z + .26], .004, .004, IRON); B.cap([X + .078, Y, Z + .15], [X, Y, Z + .26], .004, .004, IRON); if (brush) B.cap([X + .03, Y, Z + .10], [X + .075, Y + .02, Z + .30], .013, .010, HANDLE) }
  // a lunch pail with a round lid
  #pail(B, [X, Y, Z], d = 0) { const c = Math.cos(d), s = Math.sin(d); B.cap([X - .11 * c, Y - .11 * s, Z + .085], [X + .11 * c, Y + .11 * s, Z + .085], .085, .085, PAIL, -.9, [0, 0, 1]); B.cap([X - .05 * c, Y - .05 * s, Z + .19], [X + .05 * c, Y + .05 * s, Z + .19], .008, .008, IRON) }
  /** the plank whenever it hangs there, and the two men if they are at work today. looks: what they wear. Returns where they stand: { al: [x, y, look at, feet] }, and for the wall itself how near each is */
  draw(B, ms, t, looks, atWork, fast) {
    const deck = plank(ms), W = wallAt(ms), ad = ADS[adOf(W.i)], places = {}, shade = [], men = atWork ? Object.fromEntries(Object.keys(MEN).map((who) => [who, man(who, ms, t)])) : {}; if (deck) this.#stage(B, deck, t); else if (!men.al && !men.pete) return this.last = { places, shade, deck }
    for (const who in MEN) { const m = men[who], M = MEN[who], side_ = M.rope ? 1 : -1, k = looks[who].k ?? 1, colour = this.paint(m?.paint?.s.p ?? strip(who, W.hours).p, ad), hang = deck?.out >= 1, y = deck ? deck.y - .03 : 0, z = deck?.z ?? 0
      // where the pot and the pail stand when nobody has them in hand
      const rest = m?.low ? [M.board + side_ * .62, -11.42, ROOF] : m?.pack ? [M.seat + side_ * .42, y, z] : [M.board + side_ * .68, y, z], lunch = m?.low ? [M.board - side_ * .42, -11.42, ROOF] : [M.board + side_ * .38, y, z]
      if (!m || fast && m.act !== 'work' && m.act !== 'lunch') { if (hang && !(m?.tin >= .5)) this.#pot(B, rest, colour, true); continue }
      const { q } = M, cs = Math.cos(m.d), sn = Math.sin(m.d), P = (u, h, f) => [m.x + cs * f - sn * u, m.y + sn * f + cs * u, m.z + h], s = { id: who, x: m.x, y: m.y, z: m.z, d: m.d, walked: m.walked, go: m.go, ride: m.on ? m.deck : null, floor: m.floor ?? (() => m.deck), stance: .9, shift: drift(q + 5, t * .1), look: .35 * drift(q + 1, t * .13), nod: .1, lean: .02, sit: m.sit ?? 0, brolly: 0, hands: {}, reach: {} }; let tip = null
      const has = Math.max(m.pot ?? 0, m.tin ?? 0), pail = m.pail, idle = (e) => P(e * .24, .86, .06), stoop = (v) => { const c = Math.sin(Math.PI * v); s.lean = Math.max(s.lean, .02 + .42 * c); s.low = Math.max(s.low ?? 0, .55 * c); s.nod = Math.max(s.nod, .1 + .45 * c); return c }
      if (has > .001) s.reach.l = has >= .999 ? m.tin ? P(.25, .80, .05) : P(.23, .98, .20) : lift(has, [rest[0], rest[1], rest[2] + .26], m.tin ? P(.25, .80, .05) : P(.23, .98, .20), idle(1)); if (has > .001 && has < .999) { const c = stoop(has); if (!pail) s.reach.r = mixv(idle(-1), P(.02, .92, .28), c) }
      if (pail > .001) { if (pail < .999) { stoop(pail); s.reach.r = lift(pail, [lunch[0], lunch[1], lunch[2] + .2], P(-.25, .80, .05), idle(-1)) } else s.reach.r = P(-.25, .80, .05) }
      if (m.paint) this.#work(s, m, who, t, k, (v) => { tip = v })
      if (m.rope > .02) { /* hand over hand, as fast as the rope runs */ const X = HANG[M.rope], run = m.run / .56, a = frac(run), g = (f) => { const u = frac(f); return 1.62 - .52 * (u < .7 ? u / .7 : 1 - ease((u - .7) / .3)) }, down = P(.2, 1.0, .2), down2 = P(-.2, 1.0, .2); s.reach.l = mixv(down, [X, OUT - .02, m.z + g(a)], m.rope); s.reach.r = mixv(down2, [X, OUT - .02, m.z + g(a + .5)], m.rope); s.look = .1 * drift(q, t * .2) + (M.rope ? 1 : -1) * 0; s.nod = -.12; s.lean = .05 }
      if (m.reach?.k > .001) { const g = m.reach.k; s.reach.l = mixv(idle(1), m.reach.l, g); s.reach.r = mixv(idle(-1), m.reach.r, g); s.nod = .1 + .1 * g; s.lean = .02 + .08 * g }
      if (m.act === 'lunch' && m.eats > 0) { const n = t / 9 + q * .37, f = frac(n), up = ramp(.12, .24, f) * (1 - ramp(.34, .46, f)) * ramp(0, 4, m.eats); s.hands.r = mixv([-.10, 1.02, .30], [-.03, 1.42, .17], up); s.hands.l = mixv([.12, 1.0, .30], [.04, 1.40, .17], up * .9); s.nod = .18 - .1 * up; s.look = (M.rope ? 1 : -1) * -.65 * clamp(drift(q + 2, t * .11) * 1.6 + .25) * (1 - up); s.lean = .06 }
      else if (m.sit > 0) { s.hands.l = [.20, .95, .12]; s.hands.r = [-.20, .95, .12] }
      const b = person(B, s, looks[who]), L = b.hand('l'), R = b.hand('r'), side = [-sn, cs, 0]; this.bib(B, b, looks[who], side)
      // what they have with them
      if (has >= .5) this.#pot(B, [L[0], L[1], L[2] - .27], colour, !tip); else if (hang || m.low) this.#pot(B, rest, colour, true)
      if (pail >= .5) this.#pail(B, [R[0], R[1], R[2] - .2], m.d); else if (hang || m.low) this.#pail(B, lunch)
      if (tip) this.#brush(B, R, tip, m.paint.s.p.key, colour, L)
      if (m.act === 'lunch' && m.eats > 0) { const c = mixv(L, R, .5); B.cap([c[0] - .05, c[1] + .05, c[2] + .02], [c[0] + .05, c[1] + .05, c[2] + .02], .05, .05, BREAD, .35, [0, 1, 0]) }
      places[who] = [m.x, m.y, m.z + (m.sit > .5 ? .5 : 1), m.sit > .5 ? m.z - .6 : m.z]; shade.push([WALL.x - m.x, m.z + 1.0, m.y > -10.4 ? 1 : 0]) }
    return this.last = { places, shade, deck } }
  // brush on the wall right where the coat ends: long strokes to and fro, a dab of paint from the pot now and then
  #work(s, m, who, t, k, out) { const { s: S, on, v } = m.paint, { p } = S, q = MEN[who].q, z = WALL.high - (WALL.high - WALL.low) * clamp(S.down, .012, .985), half = Math.min(.21, (p.b - p.a) / 2 - .03), fine = p.key === 'letters' || p.key === 'trim', beat = p.key === 'chalk' ? 3.1 : fine ? 2.7 : 1.9, every = fine ? 17 : 13, f = frac(t / every + q * .13), dip = p.key === 'chalk' ? 0 : ramp(.82, .89, f) * (1 - ramp(.93, .995, f)), a = Math.sin(t / beat * Math.PI * 2 + q), slow = Math.sin(t * .43 + q)
    const u = S.mid + (p.key === 'trim' && !p.art ? half * Math.sin(t * .55 + q) : half * (fine ? .62 * a + .38 * slow : .9 * a)), dz = fine || p.key === 'chalk' ? .045 * Math.sin(t * 1.7 + q) : .02 * Math.sin(t * 2.3), wall = [WALL.x - u, WALL.y + .015, clamp(z + dz, WALL.low + .01, WALL.high - .01)], pot = [s.x + .23, MID - .20, s.z + .90], tip = mixv(mixv([s.x - .12, MID - .28, s.z + 1.12], wall, on), pot, dip * on)
    const h = (wall[2] - s.z) / k, high = h > 1.35 ? -1 : h > .95 ? -.4 : .35, grip = [.02, .17, .11 * high], hand = [tip[0] + grip[0] - .02 * a, tip[1] + mix(grip[1], .03, dip), tip[2] + mix(grip[2], .16, dip)]; s.reach.r = hand; const crouch = clamp((1.02 - h) / .42); s.low = .95 * crouch * (1 - dip * .3) * on; s.lean = .05 + .20 * crouch * on; s.nod = mix(.1, mix(clamp((1.5 - h) * .75, -.45, .75), .7, dip), on); s.look = clamp((s.x - wall[0]) * -.6 * -1, -.5, .5) * on * (1 - dip) + .10 * drift(q + 1, t * .13)
    // every other minute one of them leans back a little and has a look at it
    const n = t / 97 + q * .21, back = on * ramp(.02, .05, frac(n)) * (1 - ramp(.09, .12, frac(n))); if (back > 0) { s.lean = mix(s.lean, -.07, back); s.low *= 1 - back; s.nod *= 1 - .8 * back; s.look = mix(s.look, .5 * Math.sin(t * .8), back); const rest = [s.x - .20, MID - .16, s.z + 1.08]; s.reach.r = mixv(hand, rest, back); out(mixv(tip, [rest[0], rest[1] - .16, rest[2] + .10], back)) } else if (v >= .999) out(tip)
    if (v < .999) { const rim = [pot[0], pot[1] + .02, pot[2] + .15], cs = Math.cos(s.d), sn = Math.sin(s.d), idle = [s.x + cs * .06 + sn * .24, s.y + sn * .06 - cs * .24, s.z + .86]; s.reach.r = lift(v, rim, s.reach.r, idle); s.nod = Math.max(s.nod, .1 + .4 * Math.sin(Math.PI * v)); out(v >= .5 ? mixv([rim[0], rim[1] - .02, rim[2] - .17], tip, ease(2 * v - 1)) : null) }
    if (p.key === 'chalk') s.reach.l = [s.x + .20, MID - .22, s.z + 1.12] }
  #brush(B, R, tip, key, colour, L) { const v = tip.map((c, i) => c - R[i]), l = Math.hypot(...v) || 1; this.long = Math.max(this.long ?? 0, l); const n = v.map((c) => c / l), at = (d) => R.map((c, i) => c + n[i] * d); if (key === 'chalk') { B.cap(R, at(Math.min(l, .09)), .009, .008, CHALK); B.cap([L[0] - .09, L[1] - .03, L[2] - .02], [L[0] + .07, L[1] - .03, L[2] + .16], .10, .10, SKETCH, -.04, [0, .1, 1]); return }
    const wide = key === 'white' || key === 'ground' ? .062 : .030; B.cap(at(-.06), at(Math.max(.03, l - .11)), .012, .012, HANDLE); B.cap(at(Math.max(.03, l - .12)), at(l - .065), wide * .8, wide * .92, IRON, -.35, [1, 0, 0]); B.cap(at(l - .07), at(l - .012), wide * .92, wide, HAIR, -.32, [1, 0, 0]); B.cap(at(l - .03), at(l + .004), wide, wide * .9, colour, -.30, [1, 0, 0]) }
  /** white overalls: the bib and its straps */
  bib(B, b, w, side) { if (!w.bib) return; B.cap(b.U(0, 1.30, .118), b.U(0, 1.02, .142), .105, .135, w.bib, -.10, side); for (const e of [-1, 1]) B.cap(b.U(e * .085, 1.29, .125), b.U(e * .105, 1.45, .035), .019, .019, w.bib, .4, side) }
  paint(p, ad) { return (this.colours ??= {})[p.key + ad.reads] ??= p.key === 'white' || p.key === 'chalk' ? WHITEWASH : lin(p.key === 'ground' ? ad.ground : p.key === 'letters' ? ad.main : ad.trim) }
}
