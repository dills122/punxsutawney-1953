// The light at any moment: where the sun stands over Punxsutawney, what color the sky is, which lamps and windows are on.
const { sin, cos, tan, asin, atan2, PI, exp, sqrt, max, min, floor, abs } = Math, rad = PI / 180
// Mahoning Street runs 19 degrees off due east, and the picture's own compass turns with it
export const LAT = 40.9437, LON = -78.9713, TURN = 19
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (k) => k * k * (3 - 2 * k), ramp = (a, b, v) => ease(clamp((v - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k
const h1 = (n) => { const s = sin(n * 91.7 + 3.1) * 43758.5453; return s - floor(s) }
/** a smooth value read off a short list of [where, value] */
const read = (T, x) => { let i = 0; while (i < T.length - 2 && x > T[i + 1][0]) i++; const [a, u] = T[i], [b, v] = T[i + 1], k = clamp((x - a) / (b - a)); return Array.isArray(u) ? u.map((q, j) => mix(q, v[j], k)) : mix(u, v, k) }
/** bearing (clockwise from up Findley Street, which is 19 degrees off north) and height of the sun in degrees */
export function sun(ms) {
  const d = ms / 864e5 - 10957.5, g = (357.529 + .98560028 * d) * rad, q = 280.459 + .98564736 * d, L = (q + 1.915 * sin(g) + .02 * sin(2 * g)) * rad, e = (23.439 - 4e-7 * d) * rad
  const ra = atan2(cos(e) * sin(L), cos(L)), dec = asin(sin(e) * sin(L)), h = ((18.697374558 + 24.06570982441908 * d) * 15 + LON) * rad - ra, la = LAT * rad
  return { az: ((atan2(-sin(h), tan(dec) * cos(la) - sin(la) * cos(h)) / rad + TURN) % 360 + 360) % 360, el: asin(sin(la) * sin(dec) + cos(la) * cos(dec) * cos(h)) / rad }
}
// everything that follows the height of the sun
const STRENGTH = [[-.9, 0], [0, 1.2], [2, 5], [5, 10], [10, 14], [23.4, 20], [40, 31], [58, 38], [72, 40]], TINT = [[-1, [1, .30, .10]], [1, [1, .40, .15]], [5, [1, .53, .24]], [12, [1, .66, .38]], [23.4, [1, .88, .74]], [30, [1, .95, .87]]]
const CLOUD = [[-12, [1, 1, 1.1]], [-3.2, [1.35, 1, 1.05]], [1, [1.9, 1.15, .95]], [6, [2.2, 1.4, .95]], [23.4, [2.1, 1.6, 1.15]], [45, [2.3, 2.3, 2.4]]]
const HAZE = [[-14, [.29, .34, .46, 1500]], [-8, [.32, .35, .56, 1350]], [-3.2, [.42, .42, .62, 1250]], [1, [.86, .58, .54, 2300]], [6, [1, .68, .44, 3000]], [23.4, [1, .78, .56, 2600]], [45, [.62, .72, .86, 2600]]], COOL = [.66, .74, .86]
const MOOD = [[-13, -.95], [-3.2, -.45], [3, -.1], [23, -.1], [45, -.25]], SKY = [[-13, [.95, 1.15]], [-8, [.92, .9]], [-5.5, [.92, .92]], [-3.4, [.88, 1.2]], [-1.5, [.74, 1.5]], [1, [.5, 1.45]], [6, [.46, 1.45]], [23.4, [.62, 1.5]], [58, [.5, 1.5]]]
const SIDES = [319, 79, 199], SUNS = [[94, 18], [131, 40], [197, 62], [197, 26], [264, 45], [304, 18]], dir = (az, el) => [sin(az * rad) * cos(el * rad), cos(az * rad) * cos(el * rad), sin(el * rad)]
// how many windows up on the hills have a light on, by the hour: supper lamps early, nearly everybody asleep by eleven
const FAR = [[0, .05], [1, .03], [3, .015], [4.6, .04], [6, .2], [8, .1], [15.5, .08], [17.3, .3], [19, .4], [21, .34], [22.3, .18], [23.3, .08], [24, .05]]
export const ROOMS = 1280
// windows that look into one and the same room: corner rooms, bays, and pairs with no wall between them
const SHARED = ['ebn31.9 ebe338.2 ebn34.0', 'br21.4 br22.6 br23.8', 'br25.8 br27.0 br28.2', 'br210.2 br211.4 br212.6', 'br31.4 br32.6', 'br35.8 br37.0', 'wh6.17.95 whs6.0', 'wh9.155.05 whw3.25.2', 'wh9.157.95 whw3.28.1', 'mab00 mab10 mab11 mab20', 'feb0.7500 feb0.7510 feb0.7511 feb0.7520'].map((g) => g.split(' '))
export class Day {
  constructor(head, bin, rooms) { this.h = head; const half = (h) => { const e = h >> 10 & 31, m = h & 1023; return e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * m / 1024 }; this.S = Float32Array.from(new Uint16Array(bin), half); this.rooms = rooms; const stem = (r) => { if (r.shop) return null; const one = r.seed.replace(/-\d+$/, ''), k = SHARED.findIndex((g) => g.includes(one)); return k < 0 ? one : k }; this.lead = rooms.map((r, i) => r.shop ? i : rooms.findIndex((q) => stem(q) === stem(r))) /* a window in three parts is one room */; this.row = new Float32Array(head.w * head.h * 3); this.on = new Float32Array(ROOMS)
    // weights of the four sky lights for every patch of sky, measured from the direction of the sun. Down in the street the horizon is hidden; high walls see all of it
    const { w, h } = head; this.el = Array.from({ length: h }, (_, y) => 90 * ((y + .5) / h) ** 2); this.dw = this.el.map((e, y) => cos(e * rad) * 2 * (y + .5) / h); this.hid = this.el.map((e) => ramp(10, 60, e)) }
  /** ms: the moment. local: hours on the town's clock; late: 1 on a Saturday, when the stores stay open into the evening, 2 on New Year's Eve */
  at(ms, local, { grey = 0, snow = 0, rain = 0, wet = 0, mist = 0, storm = 0 } = {}, late = false) {
    const { az, el } = sun(ms), { h: H, S, row } = this, { w, h, heights: E } = H, D = {}; let i = 0; while (i < E.length - 2 && el > E[i + 1]) i++; const k = clamp((el - E[i]) / (E[i + 1] - E[i])), n = w * h * 3, night = ramp(-3, -12, el)
    // the clear sky, and the city's own glow on it once the sun is well down
    for (let y = 0; y < h; y++) { const low = exp(-this.el[y] / 11) * night, g = [.0052 * night + .0185 * low, .0084 * night + .0150 * low, .0190 * night + .0140 * low]; for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { const q = (y * w + x) * 3 + c; row[q] = mix(S[i * n + q], S[(i + 1) * n + q], k) + g[c] } }
    const cl = read(CLOUD, el).map((v, c) => mix(v, mix([1.42, 1.44, 1.53][c], [1.75, 2.05, 3.1][c], night), grey) * mix(1, [.50, .57, .60][c], storm)), C = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], N = [0, 0, 0, 0], O = C.map((c) => [...c]), M = [...N], cover = mix(.2, .96, grey)
    for (let a = 0; a < 48; a++) { const rel = (a + .5) * 7.5, x = min(w - 1, floor((rel < 180 ? rel : 360 - rel) / 180 * w)), g = SIDES.map((s) => max(0, cos((az + rel - s) * rad) + .5) ** 2), all = g[0] + g[1] + g[2]
      for (let y = 0; y < h; y++) { const s = sin(this.el[y] * rad), q = (y * w + x) * 3, l = .2126 * row[q] + .7152 * row[q + 1] + .0722 * row[q + 2]; for (let j = 0; j < 4; j++) { const v = (j ? g[j - 1] / all * (1 - s) : s) * this.dw[y], u = v * this.hid[y]; N[j] += u; M[j] += v; for (let c = 0; c < 3; c++) { const x = row[q + c] * (1 - cover) + l * cl[c] * cover; C[j][c] += u * x; O[j][c] += v * x } } } }
    D.az = az; D.el = el; D.sky = C.map((c, j) => c.map((v, q) => v / N[j] + (this.white ? night * [.0045, .0085, .0185][q] : 0))); /* snow hands the light of the sky back */ D.open = O.map((c, j) => c.map((v) => v / M[j])); D.sun = dir(az, el); const E0 = read(STRENGTH, el) / PI * ramp(-.9, .4, el) * (1 - grey) ** 1.6 * (1 - .74 * mist); D.sunlight = read(TINT, el).map((v) => v * E0)
    const near = SUNS.map((s) => { const v = dir(...s), a = Math.acos(clamp(v[0] * D.sun[0] + v[1] * D.sun[1] + v[2] * D.sun[2], -1, 1)) / rad; return exp(-((a / 24) ** 2)) + 1e-9 }), sum = near.reduce((a, b) => a + b); D.bounce = near.map((v) => v / sum)
    const gloom = Math.min(1, 1.6 * rain) * (1 - night); D.lamps = Math.max(ramp(.3, -2.9, el), .32 * gloom * ramp(26, 6, el), .8 * storm, .8 * mist * ramp(24, 8, el)); D.shops = this.#open(local, late) * max(D.lamps, .1); D.dark = max(ramp(1.5, -2.8, el), .42 * storm); D.storm = storm; D.mist = mist; D.mood = read(MOOD, el) + grey * mix(.42, .3, night) - .34 * wet * grey * (1 - night) - 1.3 * storm * (1 - .62 * night) + .95 * mist * (1 - night); [D.skyDim, D.skyRich] = read(SKY, el); D.cloudlight = cl; D.cloudy = mix(.45, 1.35, grey); D.grey = grey; D.snow = snow; D.rain = rain; D.wet = wet; [D.skyDim, D.skyRich] = [mix(D.skyDim, .9 - .42 * gloom, grey), mix(D.skyRich, 1, grey)]
    // haze takes the brightness of the low sky; warm when we look toward a low sun, cooler with the sun behind us
    const low = []; for (let b = 158; b < 230; b += 6) for (const y of [4, 6, 8, 9]) { const r = abs(((b - az) % 360 + 540) % 360 - 180), q = (y * w + min(w - 1, floor(r / 180 * w))) * 3; low.push(.2126 * row[q] + .7152 * row[q + 1] + .0722 * row[q + 2]) } const ref = low.sort((a, b) => a - b)[Math.floor(low.length * .4)]
    const thin = read([[-3.2, .8], [0, .36], [7, .24], [23.4, .34], [45, .6]], el), z = read(HAZE, el), face = ramp(-.6, .6, cos((az - 194) * rad)), warm = el > -3.2 ? mix(.25, 1, face) : 1, hc = [0, 1, 2].map((c) => mix(mix(COOL[c], z[c], .15), z[c], warm)), l = .2126 * hc[0] + .7152 * hc[1] + .0722 * hc[2]; { const g = [.95, 1, 1.1].map((v, c) => mix((1.12 - [.34, .28, .2][c] * gloom) * v, [.82, 1.06, 1.75][c], night)); D.fog = [...hc.map((v, c) => mix(v / l * ref * thin, g[c] * ref, grey * .75) * (1 - .55 * storm)), mix(z[3], mix(980, 700, night), .5 * grey + .5 * snow + .22 * rain)] } D.ref = ref
    // the fog itself: a bright nothing by day, warmer toward the sun; before daylight only the lamps are in it
    { const v = [0, 1, 2].map((c) => mix(mix([.97, 1, 1.05][c], z[c] / l, .22 * warm * (1 - night)), [.82, 1.06, 1.6][c], night) * ref * mix(.86, 1.15, night) + [.050, .036, .020][c] * D.lamps * night); D.haze = [...v, .0095 * mist] }
    // daylight inside the rooms, whiter than their lamps, as strong as the sky outside (measured against true renders of 1:36 pm)
    const north = [0, 1, 2].map((c) => (D.sky[1][c] + D.sky[2][c]) / 2), inside = ramp(-2, 6, el) * min(1, (.2126 * north[0] + .7152 * north[1] + .0722 * north[2]) / 6.35); D.inside = [.38 * inside, .55 * inside, .7 * inside]
    this.storm = storm; this.#windows(el, local, late, gloom, D); D.on = this.on; D.row = row; return D
  }
  // the signs and the big display windows: on from dusk until about eleven, midnight on a Saturday, and again before opening on dark mornings
  #open(t, late) { const T = t < 5 ? t + 24 : t, off = late === 2 ? 25.3 : late ? 23.8 : 22.95; return max(1 - ramp(off, off + .12, T), 0) * ramp(5.9, 6.05, T) }
  // who has a light on. Every room keeps its own hours
  #windows(el, t, late, gloom, D) { const on = this.on, T = t < 5 ? t + 24 : t, open = this.#open(t, late), off = late === 2 ? 25.3 : late ? 23.8 : 22.95
    on.fill(0); this.rooms.forEach((_, n) => { const i = this.lead[n], r = this.rooms[i], a = h1(i + 1), b = h1(i * 3.3 + 7), c = h1(i * 5.1 + 2); let v = 0
      if (r.shop) { const lit = T > 6.1 + .9 * a && T < off + .5 * b || this.early?.has(r.seed); v = lit ? 1 - .62 * ramp(-2, 8, el) * (1 - .8 * D.storm) : .055 }     // after hours one bulb burns in the back
      else { const dusk = el < 1.5 - 4.5 * a || t < 5, bed = late === 2 ? 24.4 + 1.6 * b : 21.4 + 2.6 * b ** 1.4; if (r.on && dusk && T >= 12 && T < bed) v = 1; else if (!r.on && dusk && c < .22 && T > 20.7 + a * 1.4 && T < 21.6 + a * 1.4 + b) v = 1; else if (t > 5 + 1.6 * a && t < 6 + 2 * a && c > .5 && el < 7) v = 1; else if (c < .012) v = el < 2 ? 1 : 0 }
      const own = this.kept?.[n] ?? this.kept?.[i]; if (own != null) v = own && el < 3.2 ? 1 : 0   // somebody we know is in
      on[n + 1] = v })
    const share = read(FAR, t); for (let b = 1; b < 256; b++) on[1024 + b] = clamp((share - (b - 1) / 253) / .008 + 1); on[0] = open * max(ramp(3.5, -2.5, el), .55 * gloom, .95 * this.storm, .8 * D.mist * ramp(24, 10, el)) }
}
