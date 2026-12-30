// What breaks up the gray of the street by day: the shadows of clouds that drift over the town, and the dark line that dripping engines have left down the middle of every lane.
import { dice } from './people.js'
const roll = dice('street'), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
// a field of clouds that repeats after CELLS patches of WIDE metres: far beyond the hills. WIND: which way it goes, in metres a second
const CELLS = 32, WIDE = 50, WIND = [2.6, -1.1]
/** for the shaders: how much sun comes through the clouds at p, looked up along the sunlight so that walls and street agree. uDrift: how far the clouds have gone, how dark their shadows are, and how much of the sky they fill */
export const CLOUDS = `uniform vec4 uDrift;float puff(vec2 i){i=mod(i,${CELLS}.);vec3 p=fract(vec3(i.xyx)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}float billow(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(puff(i),puff(i+vec2(1.,0.)),f.x),mix(puff(i+vec2(0.,1.)),puff(i+vec2(1.,1.)),f.x),f.y);}
float clouded(vec3 p){if(uDrift.z<.01)return 1.;vec2 q=(p.xy-uSun.xy/max(uSun.z,.2)*p.z)/${WIDE}.-uDrift.xy;float n=billow(q)*.62+billow(q*2.+7.3)*.27+billow(q*4.+3.1)*.11;return 1.-uDrift.z*smoothstep(uDrift.w,uDrift.w+.09,n);}`
/** where the clouds are at an hour of the town, and how they shade. grey: how much of the sky is one even cloud, which casts no shadows of its own */
export function drifting(all, grey, slow) { const s = all * 3600, wrap = (v) => ((v % CELLS) + CELLS) % CELLS; return [wrap(s * WIND[0] / WIDE), wrap(s * WIND[1] / WIDE), .84 * slow * (1 - clamp(grey * 1.6)), .53] }
// the lanes: from, to, and where cars stand and wait for the light
const LANES = [[[-66, -2.35], [30, -2.35], -10.2, 1], [[30, 2.6], [-60, 2.6], 8.4, 1], [[1.05, -70], [1.05, 9], -10.6, 0], [[-2.9, 9], [-2.9, -70], 11, 0]]
const DRIPS = LANES.flatMap(([a, b, stop, flat], n) => { const o = [], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (d, side) => [a[0] + u[0] * d - u[1] * side, a[1] + u[1] * d + u[0] * side], halt = Math.abs(stop - (flat ? a[0] : a[1]))
  for (let d = 0, i = 0; d < l; i++) { const long = 5 + 7 * roll(n, i, 'long'), gone = d > halt - 1 && d < halt + 17; if (!(gone && roll(n, i, 'cross') < .4)) o.push([...at(d, .22 * (roll(n, i, 'a') - .5)), ...at(Math.min(l, d + long), .22 * (roll(n, i, 'b') - .5)), .30 + .2 * roll(n, i, 'w'), .34 + .2 * roll(n, i, 'v'), (gone ? .13 : .20) + .10 * roll(n, i, 'k')]); d += long * .8 }
  // where they stand and wait it drips on one place
  for (let i = 0; i < 9; i++) { const d = halt - 1.3 - (i < 5 ? 1.6 * roll(n, i, 'spot') : 5.6 + 1.8 * roll(n, i, 'spot')), side = .5 * (roll(n, i, 'side') - .5), r = .13 + .2 * roll(n, i, 'r'); o.push([...at(d, side), ...at(d + .5 * roll(n, i, 'l'), side), r, r, .22 + .18 * roll(n, i, 'k')]) } return o })
/** lay them on the ground. clear: 1 on a bare street, less under rain, none under snow */
export function drips(stage, clear) { if (clear > .02) for (const [x0, y0, x1, y1, r0, r1, k] of DRIPS) stage.shadow(x0, y0, x1, y1, r0, r1, [k * clear, k * clear * .98, k * clear * .94]) }
