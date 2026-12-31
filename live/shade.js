// The sun's shadows, worked out live from the shapes of the town: three maps of what the sun can see (close, middle, far), and a fourth, every frame, of people and cars.
import * as T from 'three'
import { CLOUDS } from './street.js'
const NEAR = 76, SPAN = [NEAR, 340, 1900], C = new T.Vector3(-10, -14, 0), DEEP = 2600
/** for the shaders: how much of the sun reaches p. n: which way the surface faces */
export const SUN = `uniform sampler2D uS0,uS1,uS2,uS3;uniform mat4 uL0,uL1,uL2;uniform vec3 uSun,uSunlight;
float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float lit(sampler2D m,vec3 q,float span,float reach,float bias,float turn){float px=1./float(textureSize(m,0).x),wide=max(min(reach/(2.*span),24.*px),px*1.5),b=0.,n=0.;for(int i=0;i<8;i++){float r=(float(i)+.2)/8.,a=float(i)*2.39996+turn;float z=textureLod(m,q.xy+vec2(cos(a),sin(a))*r*wide,0.).r;if(z<q.z-bias){b+=z;n++;}}if(n<.5)return 1.;
 float gap=(q.z-b/n)*${(2 * DEEP).toFixed(1)},w=clamp(gap*.0053/(2.*span),px*.9,wide),s=0.;for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.),a=float(i)*2.39996+turn;s+=step(q.z-bias,textureLod(m,q.xy+vec2(cos(a),sin(a))*r*w,0.).r);}return s/12.;}
vec3 inside(mat4 L,vec3 p){return (L*vec4(p,1.)).xyz*.5+.5;}
float sunSeen(vec3 p,vec3 n,float live){if(uSunlight.r<1e-4)return 0.;float slope=1.+2.*(1.-abs(dot(n,uSun))),turn=hs(floor(p*61.))*6.2832;vec3 q=inside(uL0,p+n*.05*slope);vec2 e=abs(q.xy-.5);
 if(max(e.x,e.y)<.49){float s=lit(uS0,q,${NEAR.toFixed(1)},1.1,.05*slope/${(2 * DEEP).toFixed(1)},turn);if(live>.5&&s>0.)s=min(s,lit(uS3,q,${NEAR.toFixed(1)},.12,.07/${(2 * DEEP).toFixed(1)},turn));return s;}
 q=inside(uL1,p+n*.22*slope);e=abs(q.xy-.5);if(max(e.x,e.y)<.49)return lit(uS1,q,340.,1.6,.25*slope/${(2 * DEEP).toFixed(1)},turn);q=inside(uL2,p+n*1.1*slope);e=abs(q.xy-.5);return max(e.x,e.y)<.49?lit(uS2,q,1900.,3.,1.3*slope/${(2 * DEEP).toFixed(1)},turn):1.;}
${CLOUDS}
// the sun comes up over its first degree or so, instead of reaching every wall in the same instant
float sunAt(vec3 p,vec3 n,float live){return uSun.z<=0.?0.:smoothstep(0.,.022,uSun.z)*sunSeen(p,n,live)*clouded(p);}`
const opt = { glslVersion: T.GLSL3, side: T.DoubleSide, fragmentShader: 'precision lowp float;out vec4 o;void main(){o=vec4(1.);}' }, POS = 'uniform mat4 uSunView;'
export class Shade {
  constructor(gl, { v, i }, size = 4096) {
    this.gl = gl; this.u = { uSunView: { value: new T.Matrix4() } }; this.maps = [size, size >> 1, size >> 1, size].map((s) => { const t = new T.WebGLRenderTarget(s, s, { depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter, format: T.RedFormat, type: T.UnsignedByteType }), d = new T.DepthTexture(s, s, T.FloatType); d.minFilter = d.magFilter = T.NearestFilter; t.depthTexture = d; return t }); this.L = [0, 1, 2].map(() => new T.Matrix4()); this.nobody = new T.Camera(); this.things = []
    const add = (g, vs) => { const m = new T.Mesh(g, new T.ShaderMaterial({ ...opt, uniforms: this.u, vertexShader: POS + vs })); m.frustumCulled = false; this.things.push(m) }, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(v, 3)); g.setIndex(new T.BufferAttribute(i, 1)); add(g, 'void main(){gl_Position=uSunView*vec4(position,1.);}')
  }
  size(size) { if (size === this.maps[0].width) return; [size, size >> 1, size >> 1, size].forEach((s, i) => this.maps[i].setSize(s, s)); this.key = null }
  // a map looks along the sunlight; its middle keeps to whole steps so that shadows do not crawl
  #aim(s) { const z = new T.Vector3(...s).normalize(), x = new T.Vector3(-z.y, z.x, 0).normalize(), y = z.clone().cross(x); SPAN.forEach((r, k) => { const w = 1 / r; this.L[k].set(x.x * w, x.y * w, x.z * w, -x.dot(C) * w, y.x * w, y.y * w, y.z * w, -y.dot(C) * w, -z.x / DEEP, -z.y / DEEP, -z.z / DEEP, z.dot(C) / DEEP, 0, 0, 0, 1) }) }
  /** s: direction to the sun. G: the shared shader values. movers: meshes whose shadow material is ready */
  update(s, G) { const { gl, u } = this; ['uS0', 'uS1', 'uS2', 'uS3'].forEach((k, i) => { G[k].value = this.maps[i].depthTexture }); for (let k = 0; k < 3; k++) G['uL' + k].value = this.L[k]; if (s[2] < -.02) return; const key = s.map((v) => v.toFixed(5)).join(); if (key !== this.key) { this.key = key; this.#aim(s); for (let k = 0; k < 3; k++) { u.uSunView.value = this.L[k]; gl.setRenderTarget(this.maps[k]); gl.clear(false, true, false); for (const m of this.things) gl.render(m, this.nobody) } } }
  movers(list, up) { if (!up && !this.used) return; this.used = up; const { gl } = this; gl.setRenderTarget(this.maps[3]); gl.clear(false, true, false); if (up) for (const m of list) gl.render(m, this.nobody) }
}
