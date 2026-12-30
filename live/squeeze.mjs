// Squeezes the number files the page downloads (.bin → .bin.gz, less than half the size) and checks that each comes back the same.   node squeeze.mjs   after anything in data/ was made again
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'; import { gzipSync, gunzipSync } from 'node:zlib'
const D = new URL('data/', import.meta.url); let before = 0, after = 0
for (const dir of ['', 'winter/']) for (const f of readdirSync(new URL(dir, D))) if (/^(light-|shade-|cars|people|sky).*\.bin$/.test(f)) { const a = readFileSync(new URL(dir + f, D)), b = gzipSync(a, { level: 9 }); if (!gunzipSync(b).equals(a)) throw new Error(f + ' does not come back the same'); writeFileSync(new URL(dir + f + '.gz', D), b); before += a.length; after += b.length }
console.log((before / 1e6).toFixed(1) + ' MB →', (after / 1e6).toFixed(1) + ' MB')
