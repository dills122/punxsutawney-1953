import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { check } from './kit/page/opening/prepare.mjs'
const at = (f) => new URL('./' + f, import.meta.url)
test('what the page is told about its files is true: scripts, fingerprints, squeezed numbers, finished pictures', async () => { assert.deepEqual(await check(fileURLToPath(at('.'))), []) })
test('there is a painting to look at for every hour of two years', async () => {
  const { glimpse, KINDS } = await import('./glimpse.js'), { default: config } = await import('./opening.config.mjs'), seen = new Set(), from = Date.UTC(2027, 0, 1) / 36e5
  for (let h = 0; h < 2 * 365 * 24; h += 1.5) for (const sky of h % 5 ? ['any'] : ['any', 'clear', 'falling']) seen.add(glimpse(from + h, sky)); for (const k of Object.keys(KINDS)) assert.ok(seen.has(k + '-noon'), k); for (const n of seen) for (const s of ['', '-s']) assert.ok(existsSync(at(`data/stills/${n}${s}.webp`)), n + s); assert.deepEqual([...seen].sort(), config.pictures.names.toSorted())
  assert.match(glimpse(from + 171 * 24 + 23.9, 'clear'), /^summer.*-night$/); assert.match(glimpse(from + 172 * 24 + .3, 'clear'), /^summer.*-night$/); assert.match(glimpse(from + 172 * 24 + 2.2, 'clear'), /^summer.*-late$/)
})
