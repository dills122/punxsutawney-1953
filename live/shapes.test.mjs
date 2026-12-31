import test from 'node:test'
import assert from 'node:assert/strict'
import { pack, unpack } from './shapes.js'
const corners = ({ v, i }) => Array.from(i, (k) => [v[k * 3], v[k * 3 + 1], v[k * 3 + 2]])
test('packed shapes come back exact: the same triangles, in the same order', () => {
  let s = 7; const dice = () => (s = s * 16807 % 2147483647) / 2147483647, n = 4000, v = Float32Array.from({ length: n * 3 }, () => (dice() - .5) * 3000), i = Uint32Array.from({ length: 30000 }, (_, k) => (k / 9 + dice() * 300) % n)
  v.set([0, -0, 1e-30, 3.4e38, -3.4e38, .02], 0); const b = pack(v, i), back = unpack(b.buffer); assert.equal(back.i.length, i.length); assert.ok(back.v.length <= v.length); assert.deepEqual(corners(back), corners({ v, i }))
  const again = pack(back.v, back.i); assert.deepEqual(again, b, 'packing it again changes nothing')
})
test('shapes that were cut short are refused', () => {
  const b = pack(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), new Uint32Array([0, 1, 2])).buffer; assert.throws(() => unpack(b.slice(0, -1)), /damaged/); assert.throws(() => unpack(new ArrayBuffer(3)), /damaged/)
})
