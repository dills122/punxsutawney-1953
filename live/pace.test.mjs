// Does every computer get a picture it can keep up with?   node --test pace.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { ladder, Pace, SLIDES } from './pace.js'
const wide = ladder(2560, 1440, 1), usual = ladder(1920, 950, 1), phone = ladder(390, 844, 3)
// a make-believe computer: a fixed effort for every picture, and more for finer ones
const computer = (each, fixed = 4) => (r) => fixed + each * r.cost
const opening = (rungs, ms) => { const p = new Pace(rungs); let tries = 0; for (let done = false; !done;) { done = p.tried(ms(rungs[p.at])); assert.ok(++tries < 9) } return p }
const run = (p, ms, pictures) => { const seen = [p.at]; for (let i = 0; i < pictures; i++) { p.took(ms(p.rungs[p.at], i)); if (p.at !== seen.at(-1)) seen.push(p.at) } return seen }

test('every step down costs less, and no stroke is thinner than the screen can show', () => {
  for (const rungs of [wide, usual, phone, ladder(1280, 720, 1), ladder(3840, 2160, 1), ladder(500, 300, 1)]) {
    for (let i = 1; i < rungs.length; i++) assert.ok(rungs[i].cost < rungs[i - 1].cost || rungs[i].fps < rungs[i - 1].fps)
    for (const r of rungs) assert.ok(r.fine <= 2 || r.h / 30 / 2 ** r.fine >= 1.15, JSON.stringify(r))
    assert.equal(rungs.at(-1).fps, SLIDES)
  }
  assert.deepEqual([wide[0].h, wide[0].fine], [1440, 5]) // the full painting, as it always was
  assert.deepEqual([usual[0].h, usual[0].fine], [950, 4])
})
test('the opening finds the right step for fast, middling and hopeless computers', () => {
  assert.equal(opening(wide, computer(2.2)).at, 0)
  for (const each of [6, 12, 25, 60, 120]) for (const rungs of [wide, usual]) { const ms = computer(each), p = opening(rungs, ms), r = rungs[p.at]; if (r.fps !== SLIDES) assert.ok(ms(r) <= .8 * 1000 / r.fps, `${each}: ${ms(r)} ms at step ${p.at}`); if (p.at) assert.ok(ms(rungs[p.at - 1]) > .5 * 1000 / rungs[p.at - 1].fps, `${each}: could have had better than ${p.at}`) }
  assert.equal(usual[opening(usual, computer(1500)).at].fps, SLIDES)
})
test('pictures of two seconds each bring relief at once', () => {
  const p = new Pace(usual); p.at = 0; run(p, computer(600), 3); assert.ok(p.at >= usual.length - 2, 'still at step ' + p.at)
})
test('a little too slow for a second: a step down, and no going back and forth', () => {
  const p = new Pace(wide); p.at = 0; const seen = run(p, computer(4.6), 900); assert.ok(seen.length > 1 && seen.length < 4, seen.join()); assert.ok(run(p, computer(4.6), 900).length === 1)
  const q = new Pace(wide); q.at = 0; run(q, computer(4.6), 45); assert.ok(q.at > 0)
})
test('one hiccup changes nothing', () => {
  const p = new Pace(wide); p.at = 0; assert.deepEqual(run(p, (r, i) => i % 200 === 90 ? 900 : 12, 800), [0])
})
test('a fast computer that began low works its way up', () => {
  const p = new Pace(wide); p.at = 4; run(p, computer(2), 1200); assert.equal(p.at, 0)
})
test('a computer whose graphics gave up starts lower the next time', () => {
  const p = new Pace(wide, 4); while (!p.tried(5)); assert.equal(p.at, 4); run(p, () => 5, 900); assert.equal(p.at, 4)
})
test('a window of another size keeps the step it had earned', () => {
  const p = new Pace(wide); p.at = 2; p.moved(usual); assert.equal(p.at, 2); p.moved(ladder(200, 200, 1)); assert.ok(p.at < p.rungs.length)
})
test('time that every picture takes, large or small, is not blamed on its size', () => {
  const ms = computer(6, 13), p = opening(usual, ms), better = usual[p.at - 1]; assert.ok(ms(usual[p.at]) <= 750 / usual[p.at].fps); assert.ok(!better || ms(better) > 700 / better.fps, `step ${p.at}, though ${better?.h} would take ${better && ms(better)}`)
})
test('a second of heavier pictures while leaning in costs nothing, and a longer stretch is forgiven later', () => {
  const p = new Pace(wide); p.at = 0; assert.deepEqual(run(p, (r, i) => i % 300 > 270 ? 34 : 18, 900), [0])
  run(p, () => 40, 60); assert.ok(p.at > 0); run(p, (r) => 2 * r.cost, 1500); assert.equal(p.at, 0)
})
