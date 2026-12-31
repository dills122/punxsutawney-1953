import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
const at = (f) => new URL('./' + f, import.meta.url), text = (f) => readFileSync(at(f), 'utf8')
test('the page asks for every script it needs at once, and for no other', () => {
  const all = new Set(), follow = (f) => { if (all.has(f)) return; all.add(f); for (const [, m] of text(f).matchAll(/^\s*(?:import|export)[^'"\n]*from\s*['"]([^'"]+)['"]/gm)) follow(m === 'three' ? 'vendor/three.module.js' : new URL(m, 'x://x/' + f).pathname.slice(1)) }
  follow('main.js'); follow('start.js'); const page = text('index.html'), asked = [...page.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]); assert.deepEqual(asked.toSorted(), [...all].sort()); assert.ok(page.indexOf('importmap') < page.indexOf('modulepreload'), 'some browsers ignore the import map otherwise')
})
test('there is a painting to look at for every hour of two years', async () => {
  const { glimpse, KINDS } = await import('./glimpse.js'), seen = new Set(), from = Date.UTC(2027, 0, 1) / 36e5
  for (let h = 0; h < 2 * 365 * 24; h += 1.5) for (const sky of h % 5 ? ['any'] : ['any', 'clear', 'falling']) seen.add(glimpse(from + h, sky)); for (const k of Object.keys(KINDS)) assert.ok(seen.has(k + '-noon'), k); for (const n of seen) for (const s of ['', '-s']) assert.ok(existsSync(at(`data/stills/${n}${s}.webp`)), n + s); assert.equal(seen.size, 128)
  assert.match(glimpse(from + 171 * 24 + 23.9, 'clear'), /^summer.*-night$/); assert.match(glimpse(from + 172 * 24 + .3, 'clear'), /^summer.*-night$/); assert.match(glimpse(from + 172 * 24 + 2.2, 'clear'), /^summer.*-late$/)
})
