// Lightning over the hill: a soft light in the clouds, and now and then the bolt itself. Never more than one at a time, and nothing that flickers.
import { strikes } from './season.js'
const clamp = (v) => Math.max(0, Math.min(1, v)), ramp = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k) }, h1 = (n) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s) }
const COLOR = [.80, .87, 1]
export class Storm {
  constructor(stage) { this.stage = stage }
  /** gentle: for people who asked their computer for less movement. Gives back how long ago it struck, and where */
  at(season, all, sky, B, { quick = false, gentle = false } = {}) { const { stage } = this; if (quick || !(stage.D.storm > .01) && !stage.D.thunder?.length) { stage.flash(0); return null } let last = null; for (const s of stage.D.thunder ?? []) { const q = (all - s.at) * 3600; if (q >= 0 && (!last || q < last.q)) last = { q, s } } if (!last) { stage.flash(0); return null }
    const { q, s } = last, near = 1.1 / (1 + (s.far / 3.4) ** 1.6), again = h1(s.n) < .45 ? .55 : 0, k = near * (gentle ? .3 * ramp(0, .5, q) * Math.exp(-q / .9) : ramp(0, .06, q) * Math.exp(-q / .24) * 1.35 + again * ramp(.50, .58, q) * Math.exp(-Math.max(0, q - .5) / .34)), x = .5 - .5 * s.side; stage.flash(k, x, .90)
    if (s.bolt && !gentle && q < .8) this.#bolt(B, s, x, ramp(0, .05, q) * Math.exp(-q / .16) + .4 * again * ramp(.5, .55, q) * Math.exp(-Math.max(0, q - .5) / .1)); return { q, dir: stage.toward(x, .9) } }
  // from the cloud to somewhere behind the crest, in a dozen jags, with a branch or two that lead nowhere
  #bolt(B, s, x, k) { if (k < .02) return; const { P, eye } = this.stage, far = 1700 + 420 * s.far, m = 2 * P.tan * far * 9 / 16 /* the height of the picture, that far off, in metres */, at = (u, v) => { const r = [(u * 2 - 1) * P.tan, (v * 2 - 1) * 9 / 16 * P.tan + 2 * P.shift * P.tan, -1]; return P.turn.map((a, i) => [eye.x, eye.y, eye.z][i] + far * (a[0] * r[0] + a[1] * r[1] + a[2] * r[2])) }, line = (u, v, du, dv, n, w, seed) => { let p = at(u, v); const o = [[u, v]]; for (let i = 1; i <= n; i++) { u += du + .017 * (h1(seed + i * 3.7) - .5); v += dv * (.6 + .8 * h1(seed + i * 5.3)); const q = at(u, v), r = w * m * (1 - .5 * i / n); B.cap(p, q, r, r * .95, COLOR, 1, null, 260 * k * (w > .0009 ? 1 : .55)); p = q; o.push([u, v]) } return o }
    const n = s.n % 9973, main = line(x, 1.03, .0035 * (h1(n) - .5), -.0235, 13, .00125, n); for (const i of [3 + Math.floor(3 * h1(n + 1)), 7]) if (h1(n + i) < .7) line(...main[i], .009 * (h1(n + 2 * i) < .5 ? -1 : 1), -.013, 5, .0007, n + 50 * i) }
}
