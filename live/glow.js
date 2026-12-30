// What lamps, show windows and neon do to the street after dark: warm pools on a road gone cool. Blender measured how much light falls where; this gives it color and shape.
// The same pools light the ground (as soft marks, stage.js) and everybody who walks or drives through them (the grid that figures are lit from).
export const POOLS = 40, LAMPS = 8
const COOL = [.44, .35, .10]                               // what the dark takes from the road, away from every lamp
const LAMP = [1.75, 1.3, .62], WINDOW = [1.25, .95, .46]
// show windows, from corner to corner, how far out their light reaches, and its tint. South side of Mahoning, both sides of Findley
const FRONTS = [[-26.6, -10.6, -10.6, -10.6, 1], [-40.8, -10.6, -29.2, -10.6, 1], [-50, -10.6, -43.2, -10.6, .9, [1.5, .75, .42]], [-64, -10.6, -53, -10.6, .7], [8.9, -10.4, 17.4, -10.4, .95], [20.2, -10.4, 25.2, -10.4, .95], [27.8, -10.4, 33, -10.4, .9], [-9.7, 13.6, -9.7, 22.4, 1], [-9.7, 25, -9.7, 30, .8], [-25, 11.2, -12.4, 11.2, 1.15]]
// the show window of the house we look out of: its light falls on the near corner, just inside the picture
const OURS = [7.4, 10.6, 11.4, 11.6, 5.2, [2.6, 2, 1.0]]
// neon: where its color comes down on the pavement, how wide, which color, how strongly
const NEON = [[-8.3, 12.1, 2.9, [.25, .95, .42]], [-7.7, 10.3, 2.2, [1.3, .20, .16]], [-4.6, 9.4, 4.6, [.04, .34, .16]], [-46.6, -9.2, 3.2, [1.7, .16, .10]], [17.6, -9.2, 2.3, [1.1, .62, .06]], [6.6, -44.6, 3, [1.3, .22, .5]]]
export class Glow {
  constructor(place, eye) { const far = ([x, y]) => Math.hypot(x - eye.x, y - eye.y); this.lamps = [...place.lamps].sort((a, b) => far(a) - far(b)); this.n = 0; this.at = new Float32Array(POOLS * 4); this.c = new Float32Array(POOLS * 4); this.heads = this.lamps.filter(([x, y]) => far([x, y]) < 60).slice(0, LAMPS) }
  #pool(x0, y0, x1, y1, r, c, k) { if (k < .004 || this.n >= POOLS) return; const i = 4 * this.n++; this.at.set([x0, y0, x1, y1], i); this.c.set([c[0] * k, c[1] * k, c[2] * k, r], i) }
  /** worked out afresh for every moment. lamps and shops: how far on they are; dark: how much of the day is gone; wet, snow: a wet road drinks the light and gives it back as reflections, snow spreads it */
  read(D) { this.n = 0; const k = D.lamps * D.dark; this.cool = COOL.map((v) => v * k * (1 - .35 * D.snow)); if (k < .01) return
    for (const [x, y] of this.lamps) if (y > -100) this.#pool(x, y, x, y, 4.6, LAMP, k)
    const s = D.shops * D.dark; for (const [x0, y0, x1, y1, v, c = WINDOW] of FRONTS) { const out = x0 === x1 ? [1, 0] : [0, y0 > 0 ? -1.3 : 1]; this.#pool(x0 + 2.6 * out[0], y0 + 2.6 * out[1], x1 + 2.6 * out[0], y1 + 2.6 * out[1], 4.4, c, v * s) }
    this.#pool(...OURS, s)
    for (const [x, y, r, c] of NEON) this.#pool(x, y, x, y, r, c, s) }
  /** on the ground */
  lay(stage) { if (this.cool[0] > .004) stage.shadow(-20, 0, -20.01, 0, 400, 400, this.cool, 2); for (let i = 0; i < this.n; i++) { const [x0, y0, x1, y1] = this.at.subarray(4 * i, 4 * i + 4), [r, g, b, w] = this.c.subarray(4 * i, 4 * i + 4); stage.shadow(x0, y0, x1, y1, w, w, [-r, -g, -b], 2) } }
}
/** the same for whoever stands there: v.x, v.y in metres */
export const GLOWING = `uniform vec4 uPool[${POOLS}],uPoolC[${POOLS}];uniform vec3 uCool;uniform int uPools;vec3 glowing(vec2 p){vec3 c=1.-uCool;for(int i=0;i<uPools;i++){vec2 a=uPool[i].xy,d=uPool[i].zw-a;float l=dot(d,d),t=l>1e-5?clamp(dot(p-a,d)/l,0.,1.):0.,q=length(p-a-d*t)/uPoolC[i].w;c*=1.+uPoolC[i].rgb*exp(-q*q*1.4);}return c;}`
