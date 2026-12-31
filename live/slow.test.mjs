// People keep their shape however few pictures a computer manages. node --test slow.test.mjs
import './three.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const { Folk } = await import('./folk.js'), D = new URL('data/', import.meta.url), head = JSON.parse(readFileSync(new URL('people.json', D))), b = readFileSync(new URL('people.bin', D)), bin = b.buffer.slice(b.byteOffset, b.byteOffset + b.length)
const { looksFor } = await import('./looks.js'), all = Object.values(looksFor('mild')), looks = [all.find((w) => !w.skirt), all.find((w) => w.skirt)]
/** the highest and the lowest a head comes above the ground, for somebody who walks, stops, and walks on */
const heads = (every) => { const F = new Folk({}, head, bin), hs = []; for (const [i, w] of looks.entries()) { let x = 0; for (let t = 0; t < 60; t += every) { const u = t % 12, go = Math.max(0, Math.min(1, u / 1.5, (7 - u) / 1.5)); x += go * .9 * every; F.begin(t); const r = F.person({ cap() {}, fade: 1 }, { id: 'w' + i, x, y: 0, z: 0, d: 0, walked: x, go, stride: 1.15 }, w); hs.push(r.head(.12, 0, 1.52)[2]) } } return [Math.min(...hs), Math.max(...hs)] }
const usual = heads(1 / 60)
for (const fps of [30, 15, 8, 6, 5, 4, 3, 2.5, 2]) test(`at ${fps} pictures a second nobody flies up or sinks down`, () => { const [low, high] = heads(1 / fps); assert.ok(Math.abs(low - usual[0]) < .08 && Math.abs(high - usual[1]) < .04, `heads between ${low.toFixed(2)} and ${high.toFixed(2)} m, at 60 a second ${usual[0].toFixed(2)} to ${usual[1].toFixed(2)}`) })
