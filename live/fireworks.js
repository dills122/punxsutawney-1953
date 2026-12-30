// The Fourth of July, a quarter to ten in the evening: twenty minutes of fireworks over the hill, one or two at a time, at the pace of a small town that has paid for each of them. Not in the rain.
import { SHOW, fourth } from './hours.js'
import { dice } from './people.js'
import { lin } from './figures.js'
const roll = dice('fireworks'), clamp = (v) => Math.max(0, Math.min(1, v)), ramp = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k) }
const SLOT = 6.4, FAR = 900, COLORS = ['#ffb23e', '#ff4a30', '#5d8dff', '#58d86a', '#ffe2a8', '#ffb23e', '#ff4a30'].map(lin)
/** those in the air: when each one opened (seconds into the show), and where in the picture. In the last minute everything goes up that is left */
export const shells = (all) => { if (!fourth(all)) return []; const q = (all % 24 - SHOW.from) * 3600, long = (SHOW.to - SHOW.from) * 3600, o = []; if (q < 0 || q > long + 8) return o; const add = (k, at) => { if (at < long && q > at - 2 && q < at + 4.5) o.push({ k, q: q - at, x: .50 + .34 * roll(k, 'x'), y: .845 + .075 * roll(k, 'y'), big: .75 + .45 * roll(k, 'big'), color: COLORS[Math.floor(roll(k, 'color') * COLORS.length)], tail: roll(k, 'kind') < .4 }) }, n = Math.floor(q / SLOT); for (let k = Math.max(0, n - 1); k <= n + 1; k++) { if (roll(k, 'is') < .86) add(k, k * SLOT + 2 + 4 * roll(k, 'at')); if (k * SLOT > long - 52) for (let i = 1; i < 7; i++) add(k + 5000 * i, k * SLOT + 6 * (i - roll(k, 'more', i)) / 6) } return o }
export class Fireworks {
  constructor(stage) { this.stage = stage }
  /** wet: how hard it rains. gentle: for people who asked for less movement: they only glow and fade */
  draw(all, B, { wet = 0, quick = false, gentle = false } = {}) { if (quick || wet > .05) return; for (const s of shells(all)) this.#shell(s, B, gentle) }
  #shell({ k, q, x, y, big, color, tail }, B, gentle) { const { P, eye } = this.stage, m = 2 * P.tan * FAR * 9 / 16, E = [eye.x, eye.y, eye.z], at = (u, v) => { const r = [(u / (16 / 9) * 2 - 1) * P.tan, (v * 2 - 1) * 9 / 16 * P.tan + 2 * P.shift * P.tan, -1]; return P.turn.map((a, i) => E[i] + FAR * (a[0] * r[0] + a[1] * r[1] + a[2] * r[2])) }, dot = (a, b, r, g) => B.cap(a, b, r * m, r * m * .8, color, 1, null, g)
    if (q < 0) { if (q > -1.5) { const u = 1 + q / 1.5, v = .70 + (y - .70) * (1 - (1 - u) ** 2); if (v > .74) dot(at(x + .004 * (1 - u), v - .008), at(x, v), .0007, 26 * (1 - .6 * u)) } return }
    const life = tail ? 3.6 : 2.5, grow = (t) => .082 * big * (1 - Math.exp(-(gentle ? 1.2 : 2.7) * t)), fall = (t) => (tail ? .010 : .005) * t * t, die = (1 - ramp(life * .45, life, q)) * ramp(0, .06, q); if (die <= 0) return; const N = 46
    for (let i = 0; i < N; i++) { const z = 1 - 2 * (i + .5) / N, a = i * 2.39996 + k, f = Math.sqrt(1 - z * z), e = .88 + .2 * roll(k, i, 'e'), dx = f * Math.cos(a) * e, dy = z * e, back = Math.max(0, q - (tail ? .55 : .22)), p = (t) => at(x + dx * grow(t), y + dy * grow(t) - fall(t)), spark = q > life * .5 ? .55 + .45 * Math.sin(q * 9 + i * 2.1) : 1; dot(p(back), p(q), .00072, (17 * Math.exp(-q * 1.1) + 6) * die * spark) }
    if (q < .5) dot(at(x, y - .001), at(x, y + .001), .003, 46 * Math.exp(-q * 7)) }
}
