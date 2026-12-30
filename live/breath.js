// Breath in the cold: whoever is out in winter lets go of a small pale cloud now and then. It stays where it was breathed out, spreads and is gone within a second or two.
import * as T from 'three'
import { METER } from './stage.js'
import { SUN } from './shade.js'
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ramp = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k) }, frac = (v) => v - Math.floor(v), number = (id) => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 99991; return h }
// how cold the air is over a day, and so how much of it shows
const COLD = [[0, .9], [7.5, 1], [9.5, .75], [13, .42], [16, .5], [18.5, .8], [24, .9]], cold = (h) => { let i = 0; while (i < COLD.length - 2 && h > COLD[i + 1][0]) i++; const [a, u] = COLD[i], [b, v] = COLD[i + 1]; return u + (v - u) * clamp((h - a) / (b - a)) }
const PUFFS = 3, GAP = .26, LIFE = 1.7
export class Breath {
  constructor(G, max = 700) { this.max = max; this.was = new Map(); this.n = 0; const g = this.g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.b = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2); for (const q of [this.a, this.b]) q.setUsage(T.DynamicDrawUsage); g.setAttribute('a', this.a); g.setAttribute('b', this.b)
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: G, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      vertexShader: 'in vec4 a;in vec2 b;uniform mat4 uVP;uniform vec3 uEye;out vec2 q;out vec3 vP;flat out vec2 k;void main(){vec3 e=normalize(uEye-a.xyz),s=normalize(cross(vec3(0.,0.,1.),e)),u=cross(e,s);q=position.xy;k=b;vP=a.xyz+(s*q.x+u*q.y)*a.w;gl_Position=uVP*vec4(vP,1.);}',
      fragmentShader: `precision highp float;in vec2 q;in vec3 vP;flat in vec2 k;${METER}${SUN}uniform vec3 uC[4],uLamp;layout(location=0) out vec4 o;layout(location=1) out vec4 who;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){float n=ns(q*1.7+k.y*61.)*.65+ns(q*3.9+k.y*23.)*.35,d=1.-smoothstep(.15,1.,length(q)+(n-.5)*.75);vec3 c=.92*((uC[0]+uC[1]+uC[2]+uC[3])*.30+uSunlight*.12+uLamp*.05);o=vec4(c*X(),clamp(d*k.x,0.,.9));who=vec4(0.);}` })); this.mesh.frustumCulled = false; this.mesh.twin = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial()); this.mesh.twin.visible = false }
  /** t: the walking clock; hour: of the day. quick: the day runs too fast for anybody to breathe */
  begin(t, hour, quick) { this.t = t; this.n = 0; this.k = quick ? 0 : cold(((hour % 24) + 24) % 24); if (this.was.size > 900) for (const [id, w] of this.was) if (Math.abs(w.t - t) > 9) this.was.delete(id) }
  /** somebody's mouth, which way it points, and how much of them there is to see */
  from(id, p, d, seen = 1) { if (!this.k || seen < .5) return; const { t } = this, h = number(id), long = 3.3 + 1.5 * frac(h * .618), u = t / long + frac(h * .37), n = Math.floor(u), age = (u - n) * long; let w = this.was.get(id); if (!w || w.n !== n) this.was.set(id, w = { n, at: [] }); w.t = t
    for (let j = 0; j < PUFFS; j++) { const q = age - j * GAP; if (q < 0 || q > LIFE) continue; const o = w.at[j] ??= q < .3 ? [...p, Math.cos(d), Math.sin(d)] : 0; if (!o || this.n >= this.max) continue; const i = this.n++, go = .30 * (1 - Math.exp(-q * 2.4)) + .03; this.a.array.set([o[0] + o[3] * go - .07 * q, o[1] + o[4] * go, o[2] + .09 * q, .035 + .11 * Math.sqrt(q / LIFE)], i * 4); this.b.array.set([.50 * this.k * ramp(0, .16, q) * (1 - q / LIFE) ** 1.2, frac(h * .13 + j * .29 + n * .17)], i * 2) } }
  end() { this.g.instanceCount = this.n; this.a.needsUpdate = this.b.needsUpdate = true; this.mesh.visible = this.n > 0; return this.mesh }
}
