// The two small helpers the painter needs.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const ramp = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k) }
export const dice = (...k) => { let h = 2166136261; for (const s of k.join('|')) h = Math.imul(h ^ s.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
