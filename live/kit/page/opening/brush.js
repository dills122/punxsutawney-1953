// Paints a finished picture in, stroke by stroke: a wash, the big masses, the forms, the finish.
// It ends on exactly that picture. It knows nothing of pages or files: hand it a small version, later the
// full one, and say how far along it may be. Only new strokes are drawn, the canvas keeps the rest.

const COMMON = `#version 300 es
precision highp float;
uniform sampler2D small, fine;
uniform float hasFine;
uniform vec2 size;
float dice(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y);
}
`

// One stroke is a strip. spot: where, when, its own number. kind: length, width, layer, direction
const STROKE_V = COMMON + `
in vec2 corner; in vec4 spot, kind;
uniform float now, before, span;
out vec2 at; flat out float seed, from, to, layer; flat out vec2 heart, along, reach;
void main() {
  along = vec2(cos(kind.w), sin(kind.w)); heart = spot.xy; seed = spot.w; layer = kind.z; reach = kind.xy; at = corner;
  to = clamp((now - spot.z) / span, 0., 1.); from = clamp((before - spot.z) / span, 0., 1.);
  float bend = .12 * sin(corner.x * 2. + seed * 6.);
  vec2 q = along * corner.x * reach.x * .5 + vec2(-along.y, along.x) * (corner.y + bend) * reach.y * .5;
  vec2 o = heart + q * vec2(size.y / size.x, 1.);
  gl_Position = vec4(o.x * 2. - 1., 1. - o.y * 2., 0., 1.);
}`

const STROKE_F = COMMON + `
in vec2 at; flat in float seed, from, to, layer; flat in vec2 heart, along, reach; out vec4 o;
vec3 see(vec2 p) {
  p = clamp(p, .002, .998);
  return layer < 1.5 || hasFine < .5 ? texture(small, p).rgb : textureLod(fine, p, max(0., log2(reach.y * size.y * .16))).rgb;
}
void main() {
  float u = at.x * .5 + .5, v = at.y;
  float fray = .6 * noise(vec2(v * 5. + seed * 31., seed * 7.)) + .4 * noise(vec2(v * 17. + seed * 11., seed * 3.)) - .5;
  float way = u + .2 * fray;
  if (way <= from || way > to) discard;                      // only what the brush has travelled since the last picture
  float hair = noise(vec2(v * (9. + layer * 2.) + seed * 91., u * 1.6 + seed * 17.));
  float body = smoothstep(1., .8, abs(v) + .22 * noise(vec2(u * 5. + seed * 13., seed * 3. + sign(v) * 5.)));
  float dry = smoothstep(0., .35, hair + .95 - 1.15 * smoothstep(.45, 1.08, u + .25 * fray));
  float k = body * dry * smoothstep(0., .05, u + .05 * (fray + .1));
  if (k < .04) discard;
  vec2 tall = vec2(size.y / size.x, 1.), across = vec2(-along.y, along.x) * v * reach.y * .5 * tall;
  vec2 here = heart + along * at.x * reach.x * .5 * tall + across;
  vec3 c = mix(see(heart + across * .5), see(here), layer < .5 ? .45 : layer < 1.5 ? .55 : .8);
  c *= 1. + (hair - .5) * (.16 - .03 * layer) + .05 * (fract(seed * 43.7) - .5) * (3. - layer); // ridges, and no two mixed quite alike
  o = vec4(c * k, k);
}`

const SHEET_V = COMMON + `in vec2 corner; out vec2 p; void main() { p = vec2(corner.x * .5 + .5, .5 - corner.y * .5); gl_Position = vec4(corner, 0., 1.); }`
// the whole picture at once: first as a thin wash of its colours, at the end as it is
const SHEET_F = COMMON + `
in vec2 p; out vec4 o; uniform float wash, much; uniform vec3 tone;
void main() {
  if (wash < .5) { o = vec4(texture(fine, p).rgb * much, much); return; }
  vec3 c = vec3(0.);
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 2.4, d = .07 * sqrt((float(i) + .5) / 12.);
    c += texture(small, clamp(p + d * vec2(cos(a) * size.y / size.x, sin(a)), .002, .998)).rgb / 12.;
  }
  o = vec4(mix(tone, c, .8) * (.97 + .06 * noise(p * size / 5.)) * much, much);
}`

// Each layer: how long and wide its strokes are (parts of the height), how often they cover the canvas,
// and between which two stages they begin
const LAYERS = [
  { l: 0.52, w: 0.17, over: 3.2, from: 0.03, to: 0.24 },
  { l: 0.26, w: 0.075, over: 2.8, from: 0.13, to: 0.46 },
  { l: 0.13, w: 0.032, over: 2.4, from: 0.4, to: 0.76 },
  { l: 0.085, w: 0.018, over: 1.6, from: 0.68, to: 0.94 }
]
const SPAN = 0.09 // how long one stroke takes
const WITHOUT = 0.42 // how far the small picture alone can carry it
const W = 128, H = 72 // the grid on which the directions are read

/** tone: the canvas before the first stroke, three numbers from 0 to 1. rich: how many strokes, 1 for a full-size screen. Returns null where it cannot paint */
export function brush(canvas, { tone = [0.06, 0.08, 0.09], rich = 1, seed = 7 } = {}) {
  // not where the processor has to stand in for a graphics card: it has its hands full with the living painting
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true })
  if (!gl) return null
  const stroke = build(gl, STROKE_V, STROKE_F)
  const sheet = build(gl, SHEET_V, SHEET_F)
  const ratio = canvas.width / canvas.height
  let strokes = lay(ratio, rich, seed)
  let stage = 0, washed = 0, covered = 0, hasFine = false

  gl.bindVertexArray(gl.createVertexArray())
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  const startAt = i => { for (const k of [1, 2]) gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, i * 32 + (k - 1) * 16) }
  for (const k of [1, 2]) {
    gl.enableVertexAttribArray(k)
    gl.vertexAttribDivisor(k, 1)
  }
  const load = () => gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strokes.flatMap(s => [s.x, s.y, s.when, s.seed, s.l, s.w, s.layer, s.turn])), gl.STATIC_DRAW)
  load()
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const clear = () => {
    gl.clearColor(...tone, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
  }
  clear()

  const hang = (unit, image) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    if (unit) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
  }
  const use = program => {
    gl.useProgram(program.it)
    gl.uniform1i(program.small, 0)
    gl.uniform1i(program.fine, 1)
    gl.uniform1f(program.hasFine, hasFine ? 1 : 0)
    gl.uniform2f(program.size, canvas.width, canvas.height)
    gl.viewport(0, 0, canvas.width, canvas.height)
  }
  const cover = (wash, much) => {
    use(sheet)
    gl.uniform1f(sheet.wash, wash)
    gl.uniform1f(sheet.much, much)
    gl.uniform3fv(sheet.tone, tone)
    startAt(0)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1)
  }
  const draw = (first, n, now, before) => {
    use(stroke)
    gl.uniform1f(stroke.now, now)
    gl.uniform1f(stroke.before, before)
    gl.uniform1f(stroke.span, SPAN)
    startAt(first)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n)
  }

  return {
    strokes: strokes.length,
    get stage() { return stage },
    /** how far it can go with what it has */
    get limit() { return hasFine ? 1 : strokes[0].turn === null ? 0 : WITHOUT },
    small(image, pixels) {
      hang(0, image)
      strokes = follow(strokes, pixels)
      load()
    },
    fine(image) {
      hang(1, image)
      hasFine = true
    },
    /** A graphics card prepares a program at its first use, and that takes a moment. Better now than in the middle of a stroke */
    warm() {
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(0, 0, 1, 1)
      cover(1, 0.001)
      draw(0, 40, 1, 0)
      gl.disable(gl.SCISSOR_TEST)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      clear()
    },
    /** go on to this stage, 0 to 1 */
    to(next) {
      next = Math.min(next, this.limit)
      if (next <= stage) return
      if (washed < 1) {
        const k = Math.min(1, next / 0.07)
        cover(1, k >= 1 ? 1 : (k - washed) / (1 - washed))
        washed = k
      }
      const first = strokes.findIndex(s => s.when + SPAN * 1.2 > stage)
      let end = strokes.findIndex(s => s.when > next)
      if (end < 0) end = strokes.length
      if (first >= 0 && end > first) draw(first, end - first, next, stage)
      if (next > 0.8 && hasFine) {
        // the picture itself comes through, so gently that nobody sees where the strokes end
        const k = Math.min(1, (next - 0.8) / 0.2) ** 2
        if (k > covered) cover(0, next >= 1 ? 1 : (k - covered) / (1 - covered))
        covered = k
      }
      stage = next
    }
  }
}

function build(gl, v, f) {
  const it = gl.createProgram()
  for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    gl.attachShader(it, shader)
  }
  for (const [i, name] of ['corner', 'spot', 'kind'].entries()) gl.bindAttribLocation(it, i, name)
  gl.linkProgram(it)
  if (!gl.getProgramParameter(it, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(it) || 'The brush could not be made')
  const n = gl.getProgramParameter(it, gl.ACTIVE_UNIFORMS)
  return Object.assign({ it }, ...Array.from({ length: n }, (_, i) => gl.getActiveUniform(it, i).name).map(name => ({ [name]: gl.getUniformLocation(it, name) })))
}

/** every stroke of a canvas this wide for its height, in the order they begin: from the sky down to the street, but never in a straight line */
export function lay(ratio, rich = 1, seed = 7) {
  let s = seed
  const dice = () => (s = s * 16807 % 2147483647) / 2147483647
  return LAYERS.flatMap(({ l, w, over, from, to }, layer) => {
    const n = Math.ceil(over * ratio / (l * w) * (layer ? rich : 1)) // the first layer covers everything, on any screen
    const columns = Math.max(1, Math.round(Math.sqrt(n * ratio * w / l * 2)))
    const rows = Math.ceil(n / columns)
    const wide = layer ? rich ** -0.5 : 1
    return Array.from({ length: rows * columns }, (_, i) => {
      const x = (i % columns + dice() * 1.3 - 0.15) / columns
      const y = (Math.floor(i / columns) + dice() * 1.3 - 0.15) / rows
      const when = from + (to - from) * Math.min(1, Math.max(0, 0.62 * y + 0.38 * dice()))
      return { x, y, when, seed: dice(), l: l * wide * (0.7 + 0.6 * dice()), w: w * wide * (0.7 + 0.6 * dice()), layer, loose: dice() - 0.5, turn: null }
    })
  }).sort((a, b) => a.when - b.when)
}

/**
 * The brush follows the forms. Which way they run is read from the small picture (pixels: its 128 x 72 RGBA values),
 * for a wide brush from a wide neighbourhood. Where nothing runs anywhere, as in a sky, it moves in slow curves.
 */
export function follow(strokes, pixels) {
  const light = Float32Array.from({ length: W * H }, (_, i) => (pixels[i * 4] * 0.3 + pixels[i * 4 + 1] * 0.59 + pixels[i * 4 + 2] * 0.11) / 255)
  const near = (v, most) => Math.min(most - 1, Math.max(0, v))
  const at = (x, y) => light[near(y, H) * W + near(x, W)]
  const edges = [0, 1, 2].map(() => new Float32Array(W * H))
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const a = at(x + 1, y) - at(x - 1, y), b = at(x, y + 1) - at(x, y - 1), i = y * W + x
      edges[0][i] = a * a - b * b
      edges[1][i] = 2 * a * b
      edges[2][i] = a * a + b * b
    }
  }
  const flow = LAYERS.map(({ w }) => {
    const r = Math.max(1, Math.round(w * H / 2))
    return edges.map(field => soften(soften(field, r), r))
  })
  return strokes.map(s => {
    const [a, b, much] = flow[s.layer].map(field => field[near(Math.round(s.y * H), H) * W + near(Math.round(s.x * W), W)])
    const sure = Math.hypot(a, b) / (much + 1e-6) * Math.min(1, much / 0.0025)
    const k = Math.min(1, Math.max(0, (sure - 0.12) / 0.3))
    const slow = 0.22 * Math.sin(s.x * 5 + s.y * 9 + 1.3) + s.loose * 0.3
    const edge = Math.atan2(b, a) / 2 + Math.PI / 2
    // a direction has no front and back, so the two are mixed at twice their angle
    const turn = Math.atan2(Math.sin(2 * slow) * (1 - k) + Math.sin(2 * edge) * k, Math.cos(2 * slow) * (1 - k) + Math.cos(2 * edge) * k) / 2 + s.loose * 0.16
    return { ...s, turn, l: s.l * (Math.abs(Math.sin(turn)) > 0.6 ? 0.75 : 1) }
  })
}

/** the mean of a field over a square of 2r + 1 */
function soften(field, r) {
  for (const [n, step, lines, hop] of [[W, 1, H, W], [H, W, W, 1]]) {
    const out = new Float32Array(field.length)
    for (let j = 0; j < lines; j++) {
      const v = i => field[j * hop + Math.min(n - 1, Math.max(0, i)) * step]
      let sum = 0
      for (let i = -r; i <= r; i++) sum += v(i)
      for (let i = 0; i < n; i++) {
        out[j * hop + i * step] = sum / (2 * r + 1)
        sum += v(i + r + 1) - v(i - r)
      }
    }
    field = out
  }
  return field
}
