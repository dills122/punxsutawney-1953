// The shapes that throw shadows are the biggest list of numbers the first picture needs. They travel packed: the points are numbered in the order the triangles first use them,
// every point says how far it is from the one before, and every corner how many points ago its own was new (0: it is new now). Squeezed, that is a quarter of the plain numbers, and it comes back exact.
/** v: points (Float32Array, x y z), i: triangles (Uint32Array, three points each). The triangles keep their order; points nobody uses are left out */
export function pack(v, i) {
  const bits = new Int32Array(v.buffer, v.byteOffset, v.length), to = new Int32Array(v.length / 3).fill(-1), order = [], m = i.length, ago = new Uint32Array(m)
  for (let k = 0; k < m; k++) if (to[i[k]] < 0) { to[i[k]] = order.length; order.push(i[k]) } else ago[k] = order.length - to[i[k]]
  const n = order.length, out = new Uint8Array(8 + n * 12 + m * 4); new Uint32Array(out.buffer, 0, 2).set([n, m]); const far = new Int32Array(out.buffer, 8, n * 3)
  for (let c = 0; c < 3; c++) for (let k = 0, was = 0; k < n; k++) { const x = bits[order[k] * 3 + c], d = (x - was) | 0; far[c * n + k] = d << 1 ^ d >> 31; was = x }
  for (let b = 0, at = 8 + n * 12; b < 4; b++) for (let k = 0; k < m; k++) out[at++] = ago[k] >>> 8 * b
  return out
}
/** the points and the triangles again. data: an ArrayBuffer */
export function unpack(data) {
  const [n, m] = data.byteLength < 8 ? [] : new Uint32Array(data, 0, 2); if (data.byteLength !== 8 + n * 12 + m * 4) throw new Error('the shapes are damaged')
  const far = new Int32Array(data, 8, n * 3), p = new Uint8Array(data, 8 + n * 12), bits = new Int32Array(n * 3), i = new Uint32Array(m)
  for (let c = 0; c < 3; c++) for (let k = 0, at = c * n, x = 0; k < n; k++) { const z = far[at++]; x = x + (z >>> 1 ^ -(z & 1)) | 0; bits[k * 3 + c] = x }
  for (let k = 0, next = 0; k < m; k++) { const ago = p[k] | p[m + k] << 8 | p[2 * m + k] << 16 | p[3 * m + k] << 24; i[k] = ago ? next - ago : next++ }
  return { v: new Float32Array(bits.buffer), i }
}
