// The signal, the cars, and the coal truck. Everything follows from the clock: each green light's cars are worked out from scratch and remembered.
import { dice } from './people.js'
import { cars as share, closed } from './hours.js'
import { bend, hill, COAL } from './spots.js'
export const CYCLE = 76, STEP = .2
const wrap = (t) => ((t % CYCLE) + CYCLE) % CYCLE, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => (k = clamp(k), k * k * (3 - 2 * k))
/** may cars go along a street, and may people start across it? */
export const go = (street, t) => { const c = wrap(t); return street === 'mahoning' ? c < 34 : c >= 40 && c < 70 }
/** while the Groundhog Club comes down Mahoning nobody starts across it: from when to when, on the walking clock (hog.js) */
export const HELD = { from: 0, to: -1, free: -1 } /* and until when they go as they like afterwards, with the street still closed to cars */
export const walk = (street, t) => { const c = wrap(t), k = Math.floor(t / CYCLE); return street === 'mahoning' && t > HELD.from && t < HELD.free ? t >= HELD.to : street === 'mahoning' ? c >= 41 && c < (turner('findley', k) ? 45 : 53) : c >= 1 && c < (turner('mahoning', k) ? 6 : 18) }
/** on some greens the last car along goes round the corner. It waits, half into its turn, until the last one who crosses is out of its way, and people start across for a shorter while. HOLD: how long at most, and always when the day runs fast. Always to the right, so it crosses nobody's way */
const coin = dice(11), HOLD = { mahoning: 21, findley: 61 }
export const turner = (street, k) => { const q = coin('turn', street, k); return street === 'mahoning' ? q < .3 ? 'e' : q < .52 ? 'w' : null : q < .24 ? 'n' : q < .42 ? 's' : null }
/** which light is lit: 0 red, 1 amber, 2 green */
export const lit = (street, t) => go(street, t) ? go(street, t + 3.4) ? 2 : 1 : 0
function line(p) { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const at = (d) => { let i = 1; while (i < p.length - 1 && s[i] < d) i++; const k = (d - s[i - 1]) / (s[i] - s[i - 1]); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k] }
  return { length: s.at(-1), on(d) { let x = 0, y = 0; for (let k = -2; k <= 2; k++) { const q = at(d + k * 1.6); x += q[0] / 5; y += q[1] / 5 } const a = at(d - 4), b = at(d + 4); return { x, y, d: Math.atan2(b[1] - a[1], b[0] - a[0]), z: y < -140 ? hill(x, y) : 0 } } } }
// north and south: from behind our window to far up the hill, where a car is a speck among the trees
const FAR = -380, up = []; for (let y = FAR; y <= -160; y += 12) up.push(y); up.push(-150, 48)
const lane = (x) => up.map((y) => [x + bend(y), y])
const north = line(lane(1.05)), south = line(lane(-2.9).reverse()), east = line([[-78, -2.35], [52, -2.35]]), west = line([[48, 2.6], [-58, 2.6]])
const reachN = north.length - (48 + 12.9), stopS = 48 - 13.5
// round the corners, along the same arcs that wore the road
const arc = (cx, cy, rx, ry, a, b) => Array.from({ length: 13 }, (_, i) => { const q = a + (b - a) * i / 12; return [cx + rx * Math.cos(q), cy + ry * Math.sin(q)] }), Q = Math.PI / 2, away = lane(-2.9).reverse().filter(([, y]) => y < -11), come = lane(1.05).filter(([, y]) => y < -11)
const bent = (before, bow, after) => { const path = line([...before, ...bow, ...after]), at = line([...before, bow[0]]).length; return { path, at, len: line(bow).length } }
const TURNS = { e: bent([[-78, -2.35]], arc(-9.3, -9.6, 6.4, 7.25, Q, 0), away), w: bent([[48, 2.6]], arc(7.5, 10.1, 6.45, 7.5, 3 * Q, 2 * Q), [[1.05, 48]]), n: bent(come, arc(7.5, -9.6, 6.45, 7.25, 2 * Q, Q), [[52, -2.35]]), s: bent([[-2.9, 48]], arc(-9.3, 10.1, 6.4, 7.5, 0, -Q), [[-58, 2.6]]) }
const LANES = [{ name: 'e', street: 'mahoning', path: east, stop: 78 - 12, many: 2 }, { name: 'w', street: 'mahoning', path: west, stop: 48 - 10.2, many: 2 }, { name: 'n', street: 'findley', path: north, stop: reachN, many: 1.5 }, { name: 's', street: 'findley', path: south, stop: stopS, many: 1.5 }]
// the paints and makes that stood along the curb, now on the move. A light roof on some
export const PAINTS = ['#17241f', '#0f0f11', '#566a5a', '#20304a', '#5c1a18', '#7f8178', '#bfb18c', '#0f0f11', '#3f6068', '#33241f', '#2d4436', '#16181c', '#6e1f1a', '#8a9a92'], TOPS = { 2: '#d9cfae', 5: '#23303c', 8: '#d6cdb2', 10: '#cfc29a' }, TOPPED = ['sedan', 'tudor', 'buick', 'plymouth'], KINDS = Object.entries({ sedan: 4, tudor: 3, old: 4, plymouth: 4, coupe: 3, prewar: 3, buick: 2, pickup: 2, wagon: 1, panel: 1 }).flatMap(([k, n]) => Array(n).fill(k))
// The coal truck: when it pulls up (hours) and how long it stays (minutes). The last stop is the driver's supper, with a full load for the evening. Never on Sundays or holidays
const ROUNDS = [[8.55, 27], [10.9, 24], [13.6, 28], [15.9, 26], [17.7, 88]], TRUCK = { front: 3, back: 4.2 }, PARK = 78 + COAL.x, LEAVE = 11
export class Traffic {
  constructor(seed = 5) { this.roll = dice(seed); this.known = new Map() }
  hourAt = () => 18.5
  rate = 1
  /** the coal truck's stop nearest to an hour that counts on from day to day: when it gets there and when it goes, and whether it is making a delivery */
  visit(all) { const day = Math.floor(all / 24), off = all >= 1000 && (new Date(day * 864e5).getUTCDay() === 0 || closed(all)); if (off) return null; let best = null; ROUNDS.forEach(([h, m], i) => { const from = day * 24 + h + .25 * (this.roll('coal', day, i) - .5), to = from + m * (.85 + .3 * this.roll('coal stay', day, i)) / 60, gap = Math.max(from - .06 - all, all - to - .02, 0); if (!best || gap < best.gap) best = { from, to, gap, i, id: day * 8 + i, supper: i === ROUNDS.length - 1 } }); return best }
  /** the next time it can be seen at the curb, or null */
  next(all) { for (let d = 0; d < 4; d++) { const day = (Math.floor(all / 24) + d) * 24; for (let i = 0; i < ROUNDS.length; i++) { const v = this.visit(day + ROUNDS[i][0] + .02); if (v && v.i === i && v.from > all) return v } } return null }
  /** the people on the street (cast.js), if there are any: a turning car looks out for them */
  people = null
  /** the parking places' timetable (parking.js), if there is one */
  parking = null
  /** how far along its lane a place on the street is, and the other way round */
  along(lane, x, y) { return lane === 'e' ? x + 78 : lane === 'w' ? 48 - x : lane === 's' ? 48 - y : north.length - 48 + y }
  onLane(lane, d) { const p = LANES.find((L) => L.name === lane).path; return d < p.length ? p.on(d) : null }
  /** the car that is to park there, out of the cars of its green light */
  arrival(v) { const L = LANES.find((q) => q.name === v.b.lane); return this.#group(L, v.a, L.name === 'e' && this.#brings(v.a)).find((c) => c.visit === v) ?? null }
  /** one of a green light's cars on its way: where, how fast, how it sits */
  moving(c, lane, t) { const L = LANES.find((q) => q.name === lane), u = (t - c.from) / STEP, i = Math.floor(u); if (i < 1 || i >= c.D.length - 2) return null; const f = u - i, d = this.#spline(c.D, i, f), path = c.corner?.path ?? L.path, v = (c.D[i + 1] - c.D[i]) / STEP; return { ...path.on(d), ...this.#sits(c, path, d, v, i, f), brake: v < .3 ? 1 : clamp(-(c.A[i] * (1 - f) + c.A[i + 1] * f) * .9), v } }
  // does the coal truck come with this green light's cars?
  #brings(k) { const h = this.hourAt(k * CYCLE), V = this.visit(h); return !!V && Math.floor((k * CYCLE + (V.from - h) * 3600 / this.rate) / CYCLE) === k }
  /** when a car can pull out from the curb: a gap in everything that comes along its lane, and a green light ahead if it has to pass one. out: where it is, so many seconds after it moves off */
  gap(v, out) { const L = LANES.find((q) => q.name === v.b.lane), { d } = v.b, w0 = v.z * CYCLE, H = .5, SPAN = 40, X = [], far = L.path.length, lat = (p) => L.name === 'e' ? p.y + 2.35 : L.name === 'w' ? p.y - 2.6 : L.name === 's' ? p.x + 2.9 : p.x - 1.05
    const seen = (from, to) => { X.length = 0; for (const M of LANES) for (let k = v.z - 2; k <= v.z + 4; k++) { if (M !== L && turner(M.street, k) !== M.name) continue; for (const c of this.#group(M, k, M.name === 'e' && this.#brings(k))) { if (c.visit === v || M !== L && !c.corner) continue; const path = c.corner?.path ?? M.path, row = []; let any = false; for (let q = 0; from + q * H < to; q++) { const u = (from + q * H - c.from) / STEP, i = Math.floor(u); let s = null; if (i >= 0 && i < c.D.length - 1) { s = c.D[i] + (c.D[i + 1] - c.D[i]) * (u - i); if (path !== L.path) { const p = path.on(s); s = Math.abs(lat(p)) < 1.9 && p.y > -150 ? this.along(L.name, p.x, p.y) : null } } row.push(s); any ||= s != null } if (any) X.push(row) } } }
    const way = []; for (let q = 0; q < SPAN; q += H) { const o = out(q); if (d + o.d > far) break; way.push([d + o.d, o.v]) } const light = d < L.stop + 8 ? way.findIndex(([s]) => s > Math.max(L.stop, d + .5)) * H : -1, over = d > L.stop - 8 ? 5 : 2.5      // whoever stands right at the crossing starts slowly, and needs more of the green
    for (let m = 0; m < 3; m++) { const from = w0 + m * CYCLE, last = from + (m ? CYCLE : 62); seen(from, last + SPAN); for (let s = 0; from + s < last; s += 1) { const t = from + s; if (light > 0 && !(go(L.street, t + light) && go(L.street, t + light + over) && go(L.street, t + light - 5))) continue; let ok = true; for (let q = 3; q < way.length && ok; q++) { const [a, va] = way[q], j = (s + q * H) / H; if (L.name === 'e' && a > 84 && a < 118) { const c = wrap(t + q * H); if (c > 44 && c < 60) ok = false } for (const row of X) { const b = row[j]; if (b == null) continue; const vb = row[j + 1] == null ? 0 : (row[j + 1] - b) / H, g = b - a; if (g > 0 ? g < 6.3 + .5 * va : -g < 6.3 + .9 * vb + 1.5 * Math.max(0, vb - va)) { ok = false; break } } } if (ok) return t } }
    return w0 + 30 }
  // until when the car that turns has to stand: it lets its foot off the brake as the last one steps out of its way, and if nobody crosses it does not stop at all
  #hold(L, T, open) { const most = open + HOLD[L.street] - (L.street === 'mahoning' ? 0 : 40); if (!this.people || this.rate > 20) return most; const way = []; for (let d = T.at + T.len * .4; d < T.at + T.len + 9; d += .6) { const p = T.path.on(d); way.push([p.x, p.y]) } const last = this.people.clear(L.street === 'mahoning' ? 'findley' : 'mahoning', open, way); return last == null ? open : Math.min(last - .2, open + 28) }
  #group(L, k, truck) { const full = share(this.hourAt(k * CYCLE)), due = this.parking && this.rate <= 20 && this.rate > 0 ? this.parking.due(L.name, k) : null, key = L.name + k + (full < .98 ? ':' + Math.round(full * 20) : '') + (truck ? 'T' : ''), turns = !truck && turner(L.street, k) === L.name, memo = (due ? key + 'P' + due.id + '/' + this.parking.gen : key) + (turns && this.people ? this.rate > 20 ? '>' : this.rate === 1 ? '@' + Math.round((this.hourAt(k * CYCLE) * 3600 - k * CYCLE) / 10) : '@' : ''); let g = this.known.get(memo); if (g) return g
    const roll = this.roll, open = k * CYCLE + (L.street === 'mahoning' ? 0 : 40), reach = L.stop / 5.9, corner = turns ? TURNS[L.name] : null, hold = corner && this.#hold(L, corner, open), many = Math.floor(Math.min(1.1, full) * (L.many - .7) + roll(key, 'many') * 2.4 * Math.min(1, full + .06)), cars = []
    for (let i = 0; i < many; i++) { const enter = open - reach + (-28 + 54 * (i + .15 + .7 * roll(key, i, 'gap')) / many), q = Math.floor(roll(key, i, 'paint') * PAINTS.length), kind = KINDS[Math.floor(roll(key, i, 'kind') * KINDS.length)]; cars.push({ id: key + i, enter, v0: 5.3 + 1.4 * roll(key, i, 'pace'), kind, color: PAINTS[q], top: roll(key, i, 'top') < .7 && TOPPED.includes(kind) ? TOPS[q] : null, front: 2.65, back: 2.65, d: 0, v: 0, D: [], A: [], P: [], a: 0, q: 0, w: 0, next: 0 }) }
    if (truck) cars.push({ id: 'truck' + key, enter: Math.max(open - reach + 2, ...cars.map((c) => c.enter + 4)), v0: 5, kind: 'truck', ...TRUCK, d: 0, v: 0, D: [], A: [], P: [], a: 0, q: 0, w: 0, next: 0, park: PARK })
    cars.sort((a, b) => a.enter - b.enter); if (corner && cars.length) { let m = cars.length - 1; while (m && cars[m].enter > open - reach + 9) m--; cars.length = m + 1; const c = cars[m]; c.enter = Math.min(c.enter, open - reach + 9); if (m && c.enter < cars[m - 1].enter + 2.4) c.enter = cars[m - 1].enter + 2.4; c.v0 = 6.7; c.corner = corner }
    if (due) { const park = this.parking.stopAt(due), early = park > L.stop - 1 && park < L.stop + 9; let enter = open - reach + (early ? 1.5 : -12 + 26 * roll(key, 'due')); for (let n = 0; n < 9; n++) { const c = cars.find((c) => Math.abs(c.enter - enter) < 2.8); if (!c) break; enter = c.enter + 2.9 } cars.push({ id: 'b' + due.id, visit: due, enter, v0: 5.6, kind: due.kind, color: due.color, top: due.top, front: 2.65, back: 10.2, d: 0, v: 0, D: [], A: [], P: [], a: 0, q: 0, w: 0, next: 0, park }); cars.sort((a, b) => a.enter - b.enter) }
    const t0 = cars.length ? cars[0].enter : open; let t = t0, left = cars.length
    for (let i = 0; left && i < 2400; i++, t += STEP) for (let j = 0; j < cars.length; j++) { const c = cars[j]; if (t < c.enter || c.done) continue; if (c.halt) { c.D.push(c.d); c.A.push(0); c.P.push(c.q); if (t > c.halt + 7) { c.done = 1; left-- } continue } if (!c.D.length) { c.from = t; c.v = c.v0 }
      let gap = 1e3, dv = 0; let m = j - 1; while (m >= 0 && cars[m].visit && cars[m].done) m--; const f = cars[m]; if (f && !f.done && f.d > c.d) { gap = f.d - c.d - f.back - c.front; dv = c.v - f.v }
      if (c.d > L.stop + .6) c.next = 1; if (!c.next && !go(L.street, t)) { const s = L.stop - (c.front - 2.65) - c.d; if (s < gap && s > c.v * c.v / 7 - .4) { gap = Math.max(.1, s + 1.6); dv = c.v } }
      let v0 = c.v0; if (c.corner) { const s = c.corner.at - c.d, T = c.corner; if (!c.next && !go(L.street, t) && t > open + 5) c.corner = null; else { if (s > -T.len) v0 = Math.min(v0, Math.sqrt(3.3 ** 2 + 2 * 1.0 * Math.max(0, s))); if (t < hold) { const h = T.at + T.len * .40 - c.d; if (h > -.5 && h < gap) { gap = Math.max(.1, h + 1.6); dv = c.v } } } }
      if (c.park) { const s = c.park - c.d; if (s < gap) { gap = Math.max(.05, s + 1.9); dv = c.v } }
      const want = 2 + Math.max(0, c.v * 1.3 + c.v * dv / 3.1), most = c.park ? .85 : 1.25; let a = most * (1 - (c.v / v0) ** 4 - (want / Math.max(gap, .3)) ** 2); a = Math.max(-4.5, a)
      // a foot on the pedal, not a switch: it takes a moment to pull away, the last of the braking is one steady push, and standing means standing until there is room
      if (!c.park) { if (c.v < .02 && gap < 4.3) a = 0; else if (c.v < 1.25 && a < -.1) a = Math.min(a, -.8) } a = c.a += (a - c.a) * (a < c.a ? .75 : .4); if (c.v < .02 && gap < 4.3 && !c.park) a = c.a = 0
      const v = Math.max(0, c.v + a * STEP), real = (v - c.v) / STEP; c.D.push(c.d); c.A.push(real); c.P.push(c.q); for (let n = 0; n < 8; n++) { const h = STEP / 8; c.w += h * (62 * (-real * (c.park ? .0085 : .016) - c.q) - 6 * c.w); c.q += h * c.w } c.d += (c.v + v) / 2 * STEP; c.v = v; if (c.d > (c.corner?.path ?? L.path).length || c.park && c.d > c.park - .5 && c.v < .02) { if (c.visit) { c.halt = t + STEP; c.stood = c.d; c.v = 0 } else { c.done = 1; left--; c.stood = c.d } } }
    g = cars.filter((c) => c.D.length > 1); this.known.set(memo, g); if (this.known.size > 500) this.known.delete(this.known.keys().next().value); return g }
  #sits(c, path, d, v, i, f) { const a = path.on(d - 1.4), b = path.on(d + 1.4), k = Math.atan2(Math.sin(b.d - a.d), Math.cos(b.d - a.d)) / 2.8, n = c.id.length, r = Math.min(1, v / 5); return { gone: d, steer: Math.atan(2.95 * k), roll: clamp(v * v * k * .021, -.05, .05), pitch: this.#spline(c.P, i, f) + r * .0016 * Math.sin(d * 1.9 + n), sit: r * (.005 * Math.sin(d * 1.3 + n) + .003 * Math.sin(d * 3.1)) } }
  // from the lane to the curb and back again
  #pull(x, side) { const q = ease(side), k = clamp(side), slope = 6 * k * (1 - k); return { y: -2.35 + (COAL.y + 2.35) * q, slope } }
  #truck(t, out) { const now = this.hourAt(t), V = this.visit(now); if (!V || V.gap > .1) return null; const quick = this.rate > 20, per = 3600 / Math.max(this.rate, 1e-6), show = (x, side, along, more) => { const { y, slope } = this.#pull(x, side), c = { id: 'truck', kind: 'truck', x, y, d: Math.atan2(slope * (COAL.y + 2.35) * along, 1), z: 0, color: '#1d3b2c', v: 0, brake: 0, load: 1, ...more }; out.push(c); return c }
    if (quick || this.rate <= 0) { if (now < V.from || now > V.to) return null; const k = Math.min((now - V.from) * per, (V.to - now) * per, 1); return { ...show(COAL.x, 1, 0, { k: ease(k), load: this.#load(V, now) }), V, since: (now - V.from) * 3600, left: (V.to - now) * 3600 } }
    // it comes with the last cars of one particular green light
    const t0 = t + (V.from - now) * per, k = Math.floor(t0 / CYCLE), c = this.#group(LANES[0], k, true).find((c) => c.park && !c.visit); if (!c) return null; const u = (t - c.from) / STEP, i = Math.floor(u), here = c.from + c.D.length * STEP; if (u < 1) return null
    // and leaves while Mahoning has red, or at least when nobody is coming
    let gone = t + (V.to - now) * per; gone = Math.ceil((gone - 46) / CYCLE) * CYCLE + 46
    if (i < c.D.length - 2) { const f = u - i, d = this.#spline(c.D, i, f), v = (c.D[i + 1] - c.D[i]) / STEP, x = d - 78, side = (x - COAL.x + 14) / 13; return { ...show(x, side, side > 0 && side < 1 ? 1 / 13 : 0, { v, gone: d, pitch: this.#spline(c.P, i, f), steer: side > 0 && side < 1 ? -.13 * Math.cos(Math.PI * side) : 0, turn: side > -.4 ? 1 : 0, brake: v < .3 ? 1 : clamp(-(c.A[i] * (1 - f) + c.A[i + 1] * f) * .9) }), V, since: -1, left: 1e9 } }
    const x0 = c.stood - 78; if (t < gone) return { ...show(x0, 1, 0, { gone: c.stood, load: this.#load(V, now), brake: t - here < 2 ? 1 - (t - here) / 2 : 0 }), V, since: t - here, left: gone - t }
    const w = t - gone, a = .8, top = 5.8, s = w < top / a ? a * w * w / 2 : top * top / a / 2 + top * (w - top / a), side = 1 - (s - .2) / 11.6; if (s > 44) return null; const nod = (u) => u <= 0 ? 0 : 1 - Math.exp(-3 * u) * (Math.cos(7.3 * u) + .41 * Math.sin(7.3 * u)); return { ...show(x0 + s, side, side > 0 && side < 1 ? -1 / 11.6 : 0, { gone: c.stood + s, pitch: -.0085 * a * (nod(w) - nod(w - top / a)), steer: side > 0 && side < 1 ? .15 * Math.cos(Math.PI * (1 - side)) : 0, v: Math.min(top, a * w), load: this.#load(V, V.to) }), V, since: 1e9, left: 0 } }
  /** how much coal is left on it */
  #load(V, now) { return V.supper ? 1 : 1 - .8 * ease((now - V.from - .03) / Math.max(.05, V.to - V.from - .09)) }
  #spline(D, i, f) { const [a, b, e, g] = [D[i - 1], D[i], D[i + 1], D[i + 2]]; return b + .5 * f * (e - a + f * (2 * a - 5 * b + 4 * e - g + f * (3 * (b - e) + g - a))) }
  at(t) { const out = [], now = this.hourAt(t), slow = this.rate <= 20 && this.rate > 0; if (this.parking) out.push(...this.parking.at(t, now, this.rate))
    for (const L of LANES) { const k = Math.floor(t / CYCLE); for (let q = k - 3; q <= k + 2; q++) for (const c of this.#group(L, q, slow && L.name === 'e' && this.#brings(q))) { if (c.park) continue; const m = this.moving(c, L.name, t); if (m) out.push({ id: c.id, kind: c.kind, color: c.color, top: c.top, on: 1, snow: .25, ...m }) } }
    this.truck = this.#truck(t, out); return out }
}
