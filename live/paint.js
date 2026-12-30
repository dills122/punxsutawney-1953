// Turns the scene into paint. Every stroke has its own place on the canvas and picks its color up from whatever is under it.
import * as T from 'three';
import { dice, ramp } from './kit.js';
const FS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', quad = new T.PlaneGeometry(2, 2), cam = new T.Camera();
const pass = (frag, uniforms, o = {}) => { const m = new T.Mesh(quad, new T.ShaderMaterial({ vertexShader: FS, fragmentShader: 'precision highp float;varying vec2 vUv;' + frag, uniforms, depthTest: false, depthWrite: false, ...o })); m.frustumCulled = false; return m; };
/** eight brushes on one sheet */
function brushes() { const N = 128, c = document.createElement('canvas'); c.width = N * 4; c.height = N * 2; const x = c.getContext('2d'), im = x.createImageData(N * 4, N * 2), D = im.data; for (let b = 0; b < 8; b++) { const hairs = Array.from({ length: 26 }, (_, i) => ({ y: (i + .5) / 26 + (dice('hy', b, i) - .5) * .03, v: dice('hv', b, i), a: .06 + dice('ha', b, i) ** 2 * .16, z: 1 - dice('hz', b, i) ** 1.6 * .3 })); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N, wob = Math.sin(u * 5 + b) * .012; let h = hairs[0], d = 9; for (const q of hairs) { const e = Math.abs(v + wob - q.y); if (e < d) { d = e; h = q; } } const edge = Math.min(1, Math.max(0, (Math.sqrt(Math.max(0, 1 - ((v - .5) / .47) ** 2)) * .5 - Math.abs(u - .5) * .92 + .06 - h.a * .55) * 16)), side = Math.min(1, (0.5 - Math.abs(v - .5)) * 14), dry = u > h.z ? Math.max(0, 1 - (u - h.z) * 7) : 1, k = (j + (b >> 2) * N) * N * 4 * 4 + (i + (b % 4) * N) * 4; D[k] = 255 * (.25 + .75 * h.v); D[k + 1] = 0; D[k + 2] = 0; D[k + 3] = 255; D[k + 1] = 255 * edge * side * (.35 + .65 * dry); } } x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; }
const TONE = /* glsl */`vec3 tone(vec3 c){c=1.-exp(-max(c,0.)*1.32);float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,1.14);return pow(clamp(c,0.,1.),vec3(.4545));}`;
export class Painter {
  constructor(gl, { msaa = 4, finest = 3 } = {}) {
    this.gl = gl; const half = gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float'), type = half ? T.HalfFloatType : T.UnsignedByteType; this.finest = finest; this.finish = 'combined';
    const rt = (o) => new T.WebGLRenderTarget(4, 4, { type, depthBuffer: false, ...o });
    this.scene = rt({ depthBuffer: true, samples: msaa, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); this.ten = [rt(), rt()]; this.out = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.brush = brushes();
    const u = this.u = { uScene: { value: this.scene.texture }, uTen: { value: this.ten[0].texture }, uBrush: { value: this.brush }, uView: { value: new T.Vector4(0, 0, 1, 1) }, uPx: { value: new T.Vector2() }, uSrc: { value: null }, uDir: { value: new T.Vector2() }, uTexel: { value: new T.Vector2() }, uOut: { value: this.out.texture }, uShop: { value: new T.Vector4() }, uNight: { value: 0 }, uLayered: { value: true } };
    u.uPrevious = { value: null };
    u.uPrevView = { value: new T.Vector4() };
    u.uReuse = { value: false };
    u.uCombined = { value: false };
    u.uPeople = { value: this.ten[1].texture };
    this.pTen = pass(TONE + /* glsl */`uniform sampler2D uScene;uniform vec2 uTexel;float L(vec2 o,float l){return dot(tone(textureLod(uScene,vUv+o*uTexel,l).rgb),vec3(.3,.55,.15));}
void main(){float a=L(vec2(-1,-1),0.),b=L(vec2(0,-1),0.),c=L(vec2(1,-1),0.),d=L(vec2(-1,0),0.),e=L(vec2(0),0.),f=L(vec2(1,0),0.),g=L(vec2(-1,1),0.),h=L(vec2(0,1),0.),i=L(vec2(1,1),0.);vec2 s=vec2(c+2.*f+i-a-2.*d-g,g+2.*h+i-a-2.*b-c)*.25;float far=L(vec2(0.),3.5);gl_FragColor=vec4(s.x*s.x,s.y*s.y,s.x*s.y,clamp(length(s)*1.7+abs(e-far)*.9,0.,1.));}`, u);
    this.pBlur = pass(/* glsl */`uniform sampler2D uSrc;uniform vec2 uDir;void main(){vec4 s=texture2D(uSrc,vUv)*.2;s+=(texture2D(uSrc,vUv+uDir)+texture2D(uSrc,vUv-uDir))*.17;s+=(texture2D(uSrc,vUv+uDir*2.)+texture2D(uSrc,vUv-uDir*2.))*.12;s+=(texture2D(uSrc,vUv+uDir*3.)+texture2D(uSrc,vUv-uDir*3.))*.075;s+=(texture2D(uSrc,vUv+uDir*4.)+texture2D(uSrc,vUv-uDir*4.))*.035;gl_FragColor=s;}`, u);
    // Store the soft motion mask in the unused alpha of the painting. It
    // travels with that frame even when the next frame pans or zooms.
    this.pUnder = pass(TONE + /* glsl */`
uniform sampler2D uScene, uPeople;
uniform bool uCombined;
void main(){
  float person = uCombined ? texture2D(uPeople,vUv).r : 0.;
  gl_FragColor=vec4(tone(textureLod(uScene,vUv,3.5).rgb),person);
}`, u);
    // People are often smaller than a dab of paint, and the bright ground beside them would cover them. So they are laid in once more at the end,
    // in fine dabs colored only from themselves: firmly when they are small against the brush, not at all once the brush can draw them by itself.
    u.uCrisp = { value: 1 }; u.uFolk = { value: null }; u.uDab = { value: 1 }; u.uVeil = { value: 0 };
    this.pFolk = pass(TONE + /* glsl */`
uniform sampler2D uScene, uFolk;
uniform float uDab;
void main(){
  ivec2 at = ivec2(gl_FragCoord.xy), top = textureSize(uFolk,0)-1;
  vec3 sum = vec3(0.); float m = 0., metre = 0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    ivec2 q = clamp(at+ivec2(x,y),ivec2(0),top); vec4 f = texelFetch(uFolk,q,0);
    if(f.r<.5) continue;
    float w = (x==0?2.:1.)*(y==0?2.:1.)/16.;
    sum += tone(texelFetch(uScene,q,0).rgb)*w; m += w; metre = max(metre,f.g);
  }
  if(m<.01) discard;
  float firm = 1.-smoothstep(25.,110.,1.75*metre/uDab);
  gl_FragColor = vec4(sum/m,min(1.,m*1.45)*firm);
}`, u, { transparent: true, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
    // While the view moves, strokes swell, turn and give way one by one, and many of them at once look like flashing. So every painting
    // is laid over the one before it, moved along with the view, and strokes change over a few pictures. Whoever walks there is painted afresh,
    // and so is whatever has really changed.
    this.kept = [rt(), rt()]; Object.assign(u, { uWas: { value: null }, uWasView: { value: new T.Vector4() }, uKeep: { value: 0 }, uRaw: { value: this.out.texture } });
    this.pSettle = pass(/* glsl */`
uniform sampler2D uRaw, uWas, uFolk;
uniform vec4 uView, uWasView;
uniform float uKeep;
vec4 past(vec2 q){vec2 n=vec2(textureSize(uWas,0)),x=q*n,c=floor(x-.5)+.5,f=x-c,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),d=f*(.5+f*(2.-1.5*f)),e=f*f*(-.5+.5*f),m=b+d;vec2 A=(c-1.)/n,M=(c+d/m)/n,E=(c+2.)/n;
 return (textureLod(uWas,M,0.)*(m.x*m.y)+textureLod(uWas,vec2(M.x,A.y),0.)*(m.x*a.y)+textureLod(uWas,vec2(M.x,E.y),0.)*(m.x*e.y)+textureLod(uWas,vec2(A.x,M.y),0.)*(a.x*m.y)+textureLod(uWas,vec2(E.x,M.y),0.)*(e.x*m.y))/(m.x*m.y+m.x*a.y+m.x*e.y+a.x*m.y+e.x*m.y);}
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy), top=textureSize(uRaw,0)-1; vec4 now=texelFetch(uRaw,at,0); gl_FragColor=now;
  vec2 q=(uView.xy+vUv*uView.zw-uWasView.xy)/uWasView.zw;
  if(uKeep<=0.||any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))) return;
  vec3 lo=now.rgb, hi=now.rgb; float folk=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ ivec2 p=clamp(at+ivec2(i,j),ivec2(0),top); vec3 k=texelFetch(uRaw,p,0).rgb; lo=min(lo,k); hi=max(hi,k); folk=max(folk,texelFetch(uFolk,p,0).r); }
  vec3 was=clamp(past(q).rgb,lo-.05,hi+.05); float far=distance(was,now.rgb);
  gl_FragColor.rgb=mix(now.rgb,was,uKeep*(1.-smoothstep(.12,.30,far))*(1.-.8*step(.5,folk)));
}`, u);
    // Ease the paint a little in daylight, concentrated behind the glass.
    // Preserve the broad strokes outside and let the night scene keep its paint.
    this.pFinal = pass(TONE + /* glsl */`
uniform sampler2D uOut, uScene, uPrevious;
uniform vec4 uPrevView;
uniform bool uReuse;
uniform vec2 uPx;
uniform vec4 uView, uShop;
uniform float uNight, uCrisp;
uniform bool uLayered, uCombined;
float L(vec2 o){return dot(texture2D(uOut,vUv+o/uPx).rgb,vec3(.33));}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec4 current = texture2D(uOut,vUv);
  vec3 c = current.rgb;
  vec2 p = uView.xy + vUv*uView.zw;
  float paintLight = dot(c,vec3(.33));
  vec2 border = min(p-uShop.xy,uShop.zw-p);
  float shop = smoothstep(-.09,.025,min(border.x,border.y));
  float daylight = 1. - uNight;
  vec3 pigment = tone(textureLod(uScene,vUv,.22).rgb);
  float clarity = uLayered ? 1. : (uCombined ? .32 : 0.);
  c = mix(c,pigment,daylight*(1.+clarity)*(.01+.11*shop));
  // Filter pinpricks relative to adjacent brush marks, so a single hot
  // sample cannot dominate the relief. This also keeps night fully painted.
  float left=L(vec2(-1.,0.)), right=L(vec2(1.,0.));
  float down=L(vec2(0.,-1.)), up=L(vec2(0.,1.));
  float spike=dot(c,vec3(.33))-.25*(left+right+up+down);
  c-=(.52+mix(.18,.04,clarity)*daylight)*spike*smoothstep(.035,.16,abs(spike));
  // Reproject the last unfiltered painting, before steam, snow and halos.
  // Only ease light changes near the current range of painted values.
  if (uReuse) {
    vec2 old = (p-uPrevView.xy)/uPrevView.zw;
    if (all(greaterThanEqual(old,vec2(0.))) && all(lessThanEqual(old,vec2(1.)))) {
      vec4 history = texture2D(uPrevious,old);
      float prior = dot(history.rgb,vec3(.33));
      float lo = min(paintLight,min(min(left,right),min(up,down)));
      float hi = max(paintLight,max(max(left,right),max(up,down)));
      float delta = clamp(prior,lo-.055,hi+.055)-paintLight;
      // Leave fine bristle texture alone and reject strong changes such
      // as a person passing in front of a bright window.
      float change = abs(prior-paintLight);
      float weight = smoothstep(.004,.035,change)*(1.-smoothstep(.24,.46,change));
      // Cover the newly revealed pavement as well as the current figure.
      weight *= 1.-smoothstep(.05,.64,max(current.a,history.a));
      c += delta*.48*daylight*weight;
    }
  }
  // A big stroke can carry a bright window onto a dark sleeve (or vice
  // versa). Limit the excess before adding the relief. Anchor the falloff
  // to the shop so the correction itself cannot sweep along with a walker.
  if (uCombined) {
    float front = smoothstep(-.18,.02,border.x)
      * smoothstep(uShop.y-.18,uShop.y-.07,p.y)
      * (1.-smoothstep(uShop.w-.13,uShop.w-.04,p.y));
    vec3 local = tone(textureLod(uScene,vUv,1.1).rgb);
    vec3 spill = c-local;
    float error = abs(dot(spill,vec3(.25,.6,.15)));
    c -= spill*(.65*daylight*front*max(error-.016,0.)/(error+.014));
  }
  // The brush lays the color; the drawing underneath stays. Letters, edges, bricks and chrome come back from the scene itself,
  // so they are crisp, and color that a stroke carried across an edge (pale fringes along a dark roof) goes back to its own side.
  if (uCrisp > 0.) {
    vec2 e = .4/uPx; vec3 own = .25*(tone(textureLod(uScene,vUv+e,0.).rgb)+tone(textureLod(uScene,vUv-e,0.).rgb)+tone(textureLod(uScene,vUv+vec2(e.x,-e.y),0.).rgb)+tone(textureLod(uScene,vUv+vec2(-e.x,e.y),0.).rgb)), soft = tone(textureLod(uScene,vUv,2.2).rgb), fine = own-soft;
    float edge = smoothstep(.02,.13,abs(dot(fine,vec3(.3,.55,.15)))+.5*distance(own,soft));
    c += fine*uCrisp*.55*(1.-edge);
    vec3 off = c-own; float err = length(off);
    c = mix(c,own,uCrisp*max(.72*edge,.75*smoothstep(.10,.30,err)));
  }
  float dx=right-left,dy=up-down;
  float em=clamp((dx*-.55+dy*.8),-.12,.12);
  c+=em*.34*(.35+c);
vec2 q=gl_FragCoord.xy;float wv=sin(q.x*1.57)*sin(q.y*1.57);c*=1.+wv*.012;vec2 k=vUv-.5;c*=1.-dot(k,k)*mix(.16,.34,uNight);c=mix(c,c*c*(3.-2.*c),.18);c=mix(c,vec3(dot(c,vec3(.3,.55,.15)))*vec3(.92,1.,1.1),.06*uNight);c+=(h(q)-.5)/255.;gl_FragColor=vec4(c,1.);}`, u);
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.layers = [];
    for (let i = 0; i < 5; i++) { const q = g.clone(), un = { ...u, uFade: { value: 1 }, uPaint: { value: 0 }, uCell: { value: 1 }, uGrid: { value: new T.Vector4() }, uLevel: { value: 0 }, uK: { value: 0 } }; const m = new T.Mesh(q, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: un, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor,
      blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexShader: /* glsl */`precision highp float;precision highp int;${TONE}
uniform sampler2D uScene,uTen;uniform vec4 uView,uGrid;uniform float uCell,uLevel,uK,uFade,uPaint;uniform vec2 uPx;out vec2 vB;out vec3 vC;out float vA;
uniform float uNight, uVeil;
uniform bool uLayered;
out vec2 vPaint;
float h(vec2 p,float s){p=fract((p+s*17.13)*vec2(.12334,.45621));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){int cx=int(uGrid.z)/4,cy=int(uGrid.w)/4,per=cx*cy,ph=gl_InstanceID/per,r=gl_InstanceID-ph*per;ph=(ph*7+3)&15;vec2 id=uGrid.xy+vec2(float((r%cx)*4+(ph&3)),float((r/cx)*4+(ph>>2)));
 vec2 c=(id+.5+(vec2(h(id,1.+uK),h(id,2.+uK))-.5)*.95)*uCell;vec2 uv=(c-uView.xy)/uView.zw;vec2 cu=clamp(uv,.001,.999);vA=0.;vB=vec2(0.);vC=vec3(0.);gl_Position=vec4(9.,9.,9.,1.);
 vPaint=vec2(0.);
 vec4 t = textureLod(uTen,cu,0.);
 // Until night an eye judges contrast against how dark a place is: windows in a
 // shaded wall count as much as sunlit ones. Bare road and plaster stay
 // under the bar, so they keep their broad strokes.
 float around = dot(tone(textureLod(uScene,cu,4.).rgb),vec3(.3,.55,.15));
 // Leaning in, the brush gets lighter, so windows survive the haze at dusk.
 float close = 1.-smoothstep(.12,.4,uView.w);
 // Rain hangs a veil in front of everything: the same windows, only paler, so look harder.
 t.a = max(t.a,(1.-smoothstep(mix(.6,.95,close),1.,uNight))*(1.+.8*close)*min(.16,(1.+uVeil)*.95*t.a/(around+.03)));
 float rnd = h(id,3.+uK);
 // Small changes in contrast should change pressure gradually.
 float need = uLevel<1.6 ? mix(.012,.06,clamp((uLevel-.55)/1.05,0.,1.))
   : uLevel<2.6 ? mix(.06,.13,uLevel-1.6) : mix(.13,.24,uLevel-2.6);
 need *= (.7+.6*rnd)*mix(1.,.55,smoothstep(1.4,2.6,uLevel));
 vec2 band = mix(vec2(.43,1.57),vec2(.84,1.16),uPaint)*need;
 float pressure = mix(1.,smoothstep(band.x,band.y,t.a),smoothstep(.42,.68,uLevel));
 if (pressure <= 0.) return;
 float wpx = uCell/uView.w*uPx.y;
 float lod = max(.55,log2(wpx*float(textureSize(uScene,0).y)/uPx.y*.42));
 vec4 s0 = textureLod(uScene,cu,lod);
 float hint = textureLod(uScene,cu,min(lod,mix(.85,.15,uPaint))).a;
 float J=t.x+t.y,D=t.x-t.y;
 float fl=(sin(c.x*5.1+sin(c.y*7.3)*1.7)+sin(c.y*6.2-c.x*3.1))*.35;
 float base=mix(1.2+fl*2.4,hint*3.14159,smoothstep(0.,.004,hint));
 base+=fl*.22+(h(id,4.+uK)-.5)*.34;
 // Double angles identify opposite directions. Shorten the brush when
 // the grain and the edge disagree about the axis of the stroke.
 vec2 axis=vec2(cos(2.*base),sin(2.*base));
 vec2 edge=-vec2(D,2.*t.z);
 float mag=length(edge);
 float w=smoothstep(.0002,.004,J)*mag/(J+1e-5);
 vec2 a2=mix(axis,edge/max(.00001,mag),w);
 float an=.5*atan(a2.y,a2.x+.00001);
 vec2 d=vec2(cos(an),sin(an));
 // Keep the asymmetric bristles facing the same way near vertical edges.
 if (dot(d,vec2(.8,.6))<0.) d=-d;
 float len=uCell*mix(3.1,2.3,smoothstep(0.,2.,uLevel))*(.75+.6*h(id,5.+uK));
 float wid=uCell*(1.08+.35*h(id,6.+uK));
 len*=mix(.56+.22*uPaint,1.,smoothstep(0.,.55,length(a2)));
 vec3 c0=tone(s0.rgb);
 // Integrate how far both ends can go before crossing a colour boundary.
 vec2 limit = mix(vec2(.07,.205),vec2(.115,.145),uPaint);
 vec2 reach=vec2(1./6.),openEnds=vec2(1.);
 for(int i=1;i<4;i++){
   vec2 o=d*(float(i)/6.*len)/uView.zw;
   vec3 c1=tone(textureLod(uScene,clamp(uv+o,.001,.999),lod).rgb);
   vec3 c2=tone(textureLod(uScene,clamp(uv-o,.001,.999),lod).rgb);
   openEnds*=1.-smoothstep(limit.x,limit.y,vec2(distance(c1,c0),distance(c2,c0)));
   reach+=openEnds*(i==3?1./6.:1./3.);
 }
 float f=reach.x,b=reach.y;
 float l0=len*.5*(f+b);vec2 mid=c+d*len*.25*(f-b);wid=min(wid,max(l0*.9,uCell*.55));if(rnd<.5)d=-d;vec2 n=vec2(-d.y,d.x);vec2 p=mid+d*position.x*l0+n*position.y*wid;
 // Give the broad strokes a warm or cool tint and a raised edge. The
 // highlight follows the brush across the canvas, independent of the sun.
 float load=uLayered ? (1.-uNight)*(1.-smoothstep(.5,2.35,uLevel)) : 0.;
 vPaint=vec2(load,load*dot(n,vec2(-.55,.8))*position.y*2.);
 vec3 j=vec3(h(id,7.),h(id,8.),h(id,9.))-.5;
 vC=c0*(1.+j.x*(.13+.034*load))+j*vec3(.028,.018,.034);
 vC+=j.y*load*vec3(.023,.004,-.025);
 vA=.93*pressure*uFade;
 float br=floor(h(id,10.+uK)*8.);vB=(vec2(position.x+.5,position.y+.5)*.96+.02+vec2(mod(br,4.),floor(br/4.)))*vec2(.25,.5);
 vec2 q=(p-uView.xy)/uView.zw*2.-1.;gl_Position=vec4(q,0.,1.);}`, fragmentShader: /* glsl */`precision highp float;
uniform sampler2D uBrush;
in vec2 vB, vPaint;
in vec3 vC;
in float vA;
out vec4 o;
void main(){
 vec4 b=texture(uBrush,vB);
 float grain=.91+.18*b.r+vPaint.x*.04*(b.r-.625);
 float ridge=vPaint.y*(1.-.8*b.g);
 o=vec4(vC*grain+ridge*.065,b.g*vA);
}` })); m.frustumCulled = false; m.material.uniforms = un; this.layers.push({ m, un, g: q }); }
  }
  // The tensor blur has finished with its scratch target. Reuse it for
  // one soft, camera-aligned stamp per walker, including the stride. No
  // silhouette or light is drawn into the picture by this pass.
  maskWalkers(camera, bodies) {
    const gl = this.gl;
    gl.setRenderTarget(this.ten[1]);
    gl.clear(true, false, false);
    if (!camera || !bodies?.length) return;
    if (!this.stamps || this.stamps.instanceMatrix.count < bodies.length) {
      this.stamps?.dispose();
      const mat = this.stamps?.material ?? new T.ShaderMaterial({
        depthTest: false, depthWrite: false, transparent: true,
        blending: T.CustomBlending, blendEquation: T.MaxEquation,
        vertexShader: `varying vec2 p;
          void main(){
            p=position.xy;
            vec4 center=modelViewMatrix*instanceMatrix[3];
            center.xy+=p*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
            gl_Position=projectionMatrix*center;
          }`,
        fragmentShader: `varying vec2 p;
          void main(){
            vec2 d=vec2(p.x*(1.+.34*p.y),max(0.,abs(p.y)*2.-1.));
            gl_FragColor=vec4(1.-smoothstep(.36,1.,length(d)));
          }`
      });
      this.stamps = new T.InstancedMesh(quad, mat, Math.max(32, bodies.length * 2));
      this.stamps.frustumCulled = false;
      this.stamp = new T.Matrix4();
    }
    const mesh = this.stamps;
    mesh.count = 0;
    for (const b of bodies) {
      if (b.seg.do !== 'walk' && !b.open) continue;
      const height = b.head[1] - b.y + (b.hold.brolly ? .64 : .18);
      const width = b.hold.brolly || b.hold.pram ? 1.35 : .69;
      this.stamp.makeScale(width, height * .5 + .46, 1).setPosition(b.x, b.y + height * .5, b.z);
      mesh.setMatrixAt(mesh.count++, this.stamp);
    }
    if (!mesh.count) return;
    mesh.instanceMatrix.needsUpdate = true;
    gl.render(mesh, camera);
  }
  reset() { this.lastTime = null; }
  prepareHistory(view, seconds) {
    const { u } = this, prev = u.uView.value;
    const active = this.finish !== 'layered' && u.uNight.value < 1;
    const reuse = active && this.finish === this.lastFinish && this.lastTime != null && seconds >= this.lastTime && seconds - this.lastTime < .2
      && Math.abs(view.h - prev.w) < .15 * prev.w
      && Math.abs(view.x - prev.x) < .25 * prev.z && Math.abs(view.y - prev.y) < .25 * prev.w;
    if (reuse) {
      // Swap targets. History never contains the result of the filter.
      const raw = this.out;
      this.out = this.previous ?? raw.clone();
      this.previous = raw;
      u.uPrevView.value.copy(prev);
      u.uOut.value = this.out.texture;
    }
    u.uReuse.value = reuse;
    u.uPrevious.value = reuse ? this.previous.texture : null;
    this.lastFinish = this.finish;
    this.lastTime = active ? seconds : null;
  }
  /** w, h: how many pixels to paint; k: how finely to look at the scene first */
  size(w, h, k = .75) { this.w = w; this.h = h; const sw = Math.round(w * k), sh = Math.round(h * k); this.scene.setSize(sw, sh); for (const t of this.ten) t.setSize(sw >> 1, sh >> 1); this.out.setSize(w, h); for (const t of this.kept) t.setSize(w, h); this.then = null; this.previous?.setSize(w, h); this.reset(); this.u.uPx.value.set(w, h); this.sw = sw; this.sh = sh; }
  draw(view, to = null, seconds = 0, camera, bodies) { const { gl, u } = this, go = (m, t) => { gl.setRenderTarget(t); gl.render(m, cam); }; gl.autoClear = false; this.prepareHistory(view, seconds); u.uView.value.set(view.x, view.y, view.w, view.h);
    u.uTexel.value.set(1 / this.sw, 1 / this.sh); go(this.pTen, this.ten[0]); u.uSrc.value = this.ten[0].texture; u.uDir.value.set(2 / this.sw, 0); go(this.pBlur, this.ten[1]); u.uSrc.value = this.ten[1].texture; u.uDir.value.set(0, 2 / this.sh); go(this.pBlur, this.ten[0]);
    u.uLayered.value = this.finish === 'layered';
    u.uCombined.value = this.finish === 'combined' && u.uNight.value < 1;
    if (u.uCombined.value) this.maskWalkers(camera, bodies);
    go(this.pUnder, this.out); const S0 = 1 / 30, z = Math.log2(1 / view.h); let k = Math.floor(z + .5); this.count = 0;
    // Keep transitions softer when the finest brush marks span only a
    // few pixels. The nominal grid keeps this independent of camera zoom.
    const finePx = this.h * S0 * 2 ** -this.finest;
    const paint = u.uLayered.value ? 0 : (1 - u.uNight.value) * (.12 + .88 * ramp(2.75, 5.75, finePx));
    for (const L of this.layers) {
      const lv = k - z;
      if (lv > this.finest + .3) break;
      const cell = S0 * 2 ** -k;
      const x0 = Math.floor(view.x / cell / 4 - .6) * 4, y0 = Math.floor(view.y / cell / 4 - .6) * 4;
      const nx = Math.ceil((view.x + view.w) / cell / 4 + .6) * 4 - x0;
      const ny = Math.ceil((view.y + view.h) / cell / 4 + .6) * 4 - y0;
      // Each canvas grid arrives and leaves at zero opacity during zoom.
      const fade = ramp(-.5, 0, lv) * ramp(this.finest + .3, this.finest - .2, lv);
      // Keep Midpoint's broad strokes and fade. Approach Layered's
      // gentler response to light on the two finest grids.
      L.un.uPaint.value = u.uCombined.value ? paint * (1 - .72 * ramp(.75, 2.65, lv)) : paint;
      L.un.uFade.value = fade + .85 * paint * fade * (1 - fade);
      L.un.uCell.value = cell;
      L.un.uGrid.value.set(x0, y0, nx, ny);
      L.un.uLevel.value = Math.max(0, lv);
      L.un.uK.value = ((k % 7) + 7) % 7 * 3.1;
      L.g.instanceCount = nx * ny;
      this.count += nx * ny;
      go(L.m, this.out);
      k++;
    }
    if (this.folk && u.uFolk.value) { u.uDab.value = this.h * S0 * 2 ** -this.finest; go(this.pFolk, this.out); }
    // `keep` says how much to remember: 1 while the view moves, 0 at rest
    u.uOut.value = this.out.texture; if (this.finish === 'layered') { const was = this.then; this.then = null; if (this.keep && u.uFolk.value) { this.kept.reverse(); u.uRaw.value = this.out.texture; u.uWas.value = this.kept[1].texture; if (was) u.uWasView.value.set(was.x, was.y, was.w, was.h); u.uKeep.value = was ? .82 * this.keep : 0; go(this.pSettle, this.kept[0]); u.uOut.value = this.kept[0].texture; this.then = { x: view.x, y: view.y, w: view.w, h: view.h } } }
    go(this.pFinal, to); gl.autoClear = true; }
}
