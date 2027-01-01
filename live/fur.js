// What the cat is made of: one soft shape instead of many parts. Her bones are laid in cat.js; here the space around them closes into one skin, and her markings are worked out from where on her a point is, so they stay sharp however close you come.
import * as T from 'three'
import { LIGHT, Bodies } from './figures.js'
import { shape } from './cat.js'
const MOST = 30, v4 = () => Array.from({ length: MOST }, () => new T.Vector4()), v3 = () => new T.Vector3()
const SKIN = `uniform vec4 pA[${MOST}],pB[${MOST}],pC[${MOST}],pD[${MOST}],pE[${MOST}];uniform int uMany;
float part(int i,vec3 p,out float h,out vec3 v){vec3 a=pA[i].xyz,b=pB[i].xyz-a;h=clamp(dot(p-a,b)/max(dot(b,b),1e-8),0.,1.);v=p-a-b*h;vec4 c=pC[i];vec3 q=v+c.xyz*dot(v,c.xyz)*(1./c.w-1.);return (length(q)-mix(pA[i].w,pB[i].w,h))*max(c.w,.5);}
float skin(vec3 p){float d=9.,h;vec3 v;for(int i=0;i<${MOST};i++){if(i>=uMany)break;float e=part(i,p,h,v),k=pD[i].x,q=max(k-abs(d-e),0.)/k;d=min(d,e)-q*q*k*.25;}return d;}`
const MARKS = `float n1(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(12.99,78.23)),dot(i+vec2(1.,0.),vec2(12.99,78.23)),dot(i+vec2(0.,1.),vec2(12.99,78.23)),dot(i+1.,vec2(12.99,78.23))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
uniform vec3 uFur,uDark,uPale,uPink,uIris,uBack,uBib,uHead,uSide,uCrown,uFace;uniform float uLid;
// fur at a point of her skin. along: which way it lies
vec3 coat(vec3 p,vec3 n,out vec3 along){float h,all=1e-5,white=0.,dark=0.,ear=0.,face=0.,u=0.,turn=0.;vec3 v;along=vec3(0.);
 for(int i=0;i<${MOST};i++){if(i>=uMany)break;vec4 d=pD[i],q=pE[i];if(d.w>4.5)continue;float e=part(i,p,h,v),w=exp2(-max(e,0.)*420.);if(d.w<.5)h=clamp(dot(p-pA[i].xyz,pB[i].xyz-pA[i].xyz)/max(dot(pB[i].xyz-pA[i].xyz,pB[i].xyz-pA[i].xyz),1e-8),-.9,1.9);float s=mix(d.y,d.z,h),up=dot(normalize(v+1e-6),uBack),wob=n1(vec2(s*9.,up*3.+float(i)))-.5,k=0.,l=mix(q.x,q.y,clamp(h,0.,1.));
  if(d.w<.5){float c=sin(s*37.+wob*4.2+abs(1.-up)*1.1);k=smoothstep(.1,.55,c)*smoothstep(-.35,.25,up)*(.55+.45*smoothstep(.2,.8,up));k=max(k,.75*smoothstep(.93,.985,up));l=max(l*smoothstep(.1,.45,dot(n,uBib)),smoothstep(-.55,-.9,up)*.8);}
  else if(d.w<1.5){k=.6*smoothstep(.35,.8,sin(s*30.+wob*3.))*(1.-smoothstep(.25,.6,l));l=smoothstep(.42,.58,l+wob*.18);}
  else if(d.w<2.5)k=max(smoothstep(.0,.5,sin(s*34.+wob*2.)),smoothstep(.86,.93,s));
  else if(d.w<3.5)face+=w;else ear+=w;
  all+=w;white+=w*l;dark+=w*k;u+=w*s;turn+=w*up;along+=w*(pB[i].xyz-pA[i].xyz)/max(length(pB[i].xyz-pA[i].xyz),1e-4)*(d.w>2.5?0.:1.);}
 white/=all;dark/=all;ear/=all;face/=all;u/=all;turn/=all;along+=uFace*-.02;
 vec3 q=p-uHead;q=vec3(dot(q,uSide),dot(q,uCrown),dot(q,uFace));float x=abs(q.x);
 // her face: an M on the forehead, lines out from the eyes, white around the nose and under the chin
 float m=smoothstep(.25,.75,sin(x*330.+.6))*smoothstep(.022,.034,q.y)*step(x,.03)+smoothstep(.3,.8,sin(q.y*260.+x*60.))*smoothstep(.030,.04,x)*step(q.y,.028);dark=mix(dark,.8*clamp(m,0.,1.),face);
 float muzzle=1.-smoothstep(.92,1.12,length(vec2(x/.027,(q.y+.022)/.021))+step(q.z,.02));muzzle=max(muzzle,(1.-smoothstep(.004,.008,x+max(0.,q.y-.0)*.12))*smoothstep(-.02,-.01,q.y)*step(q.y,.032)*step(.03,q.z));white=mix(white,max(white*.0,muzzle),face);
 float hair=n1(vec2(u*150.,turn*16.+u*9.))*.5+n1(vec2(u*70.+9.,turn*31.))*.5;vec3 c=mix(uFur*(1.06-.14*turn*0.),uDark,clamp(dark,0.,1.)*.92);c=mix(c,uPale,clamp(white,0.,1.));c*=.80+.40*hair;
 c=mix(c,uPink*(.75+.3*hair),ear*smoothstep(.25,.6,dot(n,uFace))*(1.-smoothstep(.006,.013,abs(x-.035+ (q.y-.05)*-.16)))*smoothstep(.040,.046,q.y));
 if(q.z>.02){vec2 e=vec2(x-.0235,q.y-.0085);e.y-=e.x*.22;float open=uLid,r=length(vec2(e.x/.0105,e.y/max(.0098*open,.0016)));c=mix(c,vec3(.012,.010,.008),1.-smoothstep(1.,1.22,r));float in_=(1.-smoothstep(.72,.86,r))*step(.3,open);c=mix(c,uIris,in_);c=mix(c,vec3(.006),in_*(1.-smoothstep(.0028,.0040,abs(e.x))));c+=vec3(.55)*in_*(1.-smoothstep(.0008,.0019,length(e-vec2(.0022*sign(q.x),.0032))));
  vec2 o=vec2(x,q.y+.0115);float nose=1.-smoothstep(.0055,.0070,x+max(0.,-o.y)*.9+max(0.,o.y-.004)*3.);c=mix(c,uPink,nose*step(.045,q.z)*step(-.0055,o.y));float mouth=(1.-smoothstep(.0008,.0018,abs(x-.0)))*step(q.y,-.0165)*step(-.0235,q.y)+(1.-smoothstep(.0008,.0018,abs(q.y+.0235+.12*(x-.006)*sign(x-.006)*-1.)))*step(x,.011);c=mix(c,uDark*.5,.6*clamp(mouth,0.,1.)*step(.045,q.z));}
 return c;}`
export class Fur {
  /** G: what the stage knows. id: how the painter tells her from people. open: for somebody on a roof the light map knows nothing of, a place [x, y] that lies as open and that it does know */
  constructor(G, { id = 0, open = null } = {}) {
    this.shade = new Bodies(G, MOST); this.bones = []; const own = this.u = { pA: { value: v4() }, pB: { value: v4() }, pC: { value: v4() }, pD: { value: v4() }, pE: { value: v4() }, uMany: { value: 0 }, uLo: { value: v3() }, uHi: { value: v3() }, uAt: { value: new T.Vector4() }, uWay: { value: new T.Vector2(1, 0) }, uSelf: { value: id }, uHere: { value: 1 }, uLid: { value: 1 } }; for (const k of ['uFur', 'uDark', 'uPale', 'uPink', 'uIris', 'uBack', 'uBib', 'uHead', 'uSide', 'uCrown', 'uFace']) own[k] = { value: v3() }
    const box = new T.BoxGeometry(1, 1, 1); box.translate(.5, .5, .5); const WORLD = 'vec3 world(vec3 q){return uAt.xyz+uAt.w*vec3(q.z*uWay.x-q.x*uWay.y,q.z*uWay.y+q.x*uWay.x,q.y);}'
    this.mesh = new T.Mesh(box, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...G, ...own }, side: T.BackSide, vertexShader: `uniform highp mat4 uVP;uniform vec3 uLo,uHi;uniform vec4 uAt;uniform vec2 uWay;out vec3 vQ;${WORLD}void main(){vQ=mix(uLo,uHi,position);gl_Position=uVP*vec4(world(vQ),1.);}`,
      fragmentShader: `precision highp float;precision highp int;in vec3 vQ;${LIGHT}${/uniform float [^;]*uNight/.test(LIGHT) ? '' : 'uniform float uNight;'}uniform highp mat4 uVP;uniform vec3 uLo,uHi;uniform vec4 uAt;uniform vec2 uWay;uniform float uMetre,uSelf,uHere;layout(location=0) out vec4 o;layout(location=1) out vec4 who;${WORLD}${SKIN}${MARKS}
void main(){if(uHere<.99&&fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))>uHere)discard;vec3 e=(uEye-uAt.xyz)/uAt.w;e=vec3(e.y*uWay.x-e.x*uWay.y,e.z,e.x*uWay.x+e.y*uWay.y);vec3 d=normalize(vQ-e),i=1./(d+vec3(1e-7)),a=(uLo-e)*i,b=(uHi-e)*i,lo=min(a,b),hi=max(a,b);float t=max(0.,max(lo.x,max(lo.y,lo.z))),far=min(hi.x,min(hi.y,hi.z)),s=1.;
for(int n=0;n<34;n++){s=skin(e+d*t);if(s<.0006||t>far)break;t+=s*.92;}if(t>far||s>.006)discard;vec3 p=e+d*t;
vec3 n=vec3(0.),way;float nook=0.;for(int i=0;i<5;i++){if(i==4)n=normalize(n);vec3 h=i==4?n*.03:(vec3(i==0||i==3,i==2||i==3,i==1||i==3)*2.-1.)*.0016;float q=skin(p+h);if(i<4)n+=h*q;else nook=mix(.5,1.,clamp(q/.028,0.,1.));}/* one place that asks for the skin, not five: cards take long to get ready for it */
vec3 c=coat(p,n,way);
vec3 P=world(p),N=normalize(vec3(n.z*uWay.x-n.x*uWay.y,n.z*uWay.y+n.x*uWay.x,n.y));float low=mix(.55+.45*smoothstep(.0,.16,p.y),1.,smoothstep(-.5,.5,n.y));
vec3 sun=sunny(P,N)*.9+sunny(P,normalize(N+uSun*.7))*.14;c*=(AROUND)*.95*nook*low+sun*mix(.7,1.,nook);
vec4 q=uVP*vec4(P,1.);vec2 j=q.xy/q.w;vec3 W=vec3(way.z*uWay.x-way.x*uWay.y,way.z*uWay.y+way.x*uWay.x,way.y);vec4 r=uVP*vec4(P+W/max(length(W),1e-4)*.05,1.);vec2 g=r.xy/r.w-j;o=vec4(fog(c,P),clamp(mod(atan(g.y*.5625,g.x),3.14159)/3.14159,.01,.99));who=vec4(1.,uMetre/q.w,uSelf,1.);gl_FragDepth=clamp(.5*q.z/q.w+.5-1.2e-5,0.,1.);}`.replace('AROUND', open ? `around(vec2(${open.map((v) => v.toFixed(1))}),N)*(1.-.68*uNight)` : 'around(P.xy,N)*mix(.8,1.05,smoothstep(0.,1.,P.z))') }))
    this.mesh.frustumCulled = false; this.mesh.twin = this.shade.mesh.twin; this.on = false }
  /** here: how much of her is there yet, while the painting opens */
  begin(here = 1) { this.on = false; this.here = here; this.shade.begin() }
  /** the cat as cat.js has her just now. w: her colors */
  cat(q, w, t, k = 1) { const { u, shade } = this, { parts, head, lid, back, bib } = shape(q, t), lo = [9, 9, 9], hi = [-9, -9, -9], c = Math.cos(q.d), s = Math.sin(q.d), out = ([x, h, f]) => [q.x + k * (f * c - x * s), q.y + k * (f * s + x * c), q.z + k * h]
    parts.forEach(({ a, b, ra, rb, k: soft, flat = 1, axis = [0, 1, 0], u0 = 0, u1 = 0, kind, w0 = 0, w1 = 0 }, i) => { u.pA.value[i].set(...a, ra); u.pB.value[i].set(...b, rb); u.pC.value[i].set(...axis, flat); u.pD.value[i].set(soft, u0, u1, kind); u.pE.value[i].set(w0, w1, 0, 0); for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], a[j] - ra, b[j] - rb); hi[j] = Math.max(hi[j], a[j] + ra, b[j] + rb) } shade.fade = shade.here = 1; shade.cap(out(a), out(b), ra * k * .96, rb * k * .96, w.fur) })
    u.uMany.value = parts.length; u.uLo.value.set(...lo.map((v) => v - .008)); u.uHi.value.set(...hi.map((v) => v + .008)); u.uAt.value.set(q.x, q.y, q.z, k); u.uWay.value.set(c, s); u.uLid.value = lid
    for (const [n, v] of [['uFur', w.fur], ['uDark', w.dark], ['uPale', w.pale], ['uPink', w.nose], ['uIris', w.eye], ['uBack', back], ['uBib', bib], ['uHead', head.at], ['uSide', head.side], ['uCrown', head.up], ['uFace', head.to]]) u[n].value.set(...v); this.on = true }
  /** what the stage has to draw: her, or nothing. Nothing waits for her: while the card is still getting ready for her fur, the painting goes on without her, and then she comes in softly */
  end(stage) { this.shade.end(); if (![this.mesh, this.mesh.twin].map((m) => stage.ok(m)).every(Boolean)) return []; const now = performance.now(); this.since ??= stage.instant ? -1e9 : now; this.u.uHere.value = this.here * Math.min(1, (now - this.since) / 1500); return this.on ? [this.mesh] : [] }
}
