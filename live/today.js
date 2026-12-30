// One day in the lives of the people you get to know, worked out from the town book: who goes where, when, and whom they stop to talk to on the way.
// A step is a walk, 'mens>feicht'; a stay in minutes, 'lunch:24-32'; or a stay until some hour, 'work@17.6'. A stay is wherever the walk before it ended.
// Nothing here is stored, and nothing is written back to the book.
import { EPOCH, DAWN, HOUR, DAY, dateOf, school, holiday } from './book.js'
import { SPOTS, PLACES, NEWS } from './spots.js'
import { dice } from './people.js'
import { shift } from './wall.js'
import { LEAVE } from './painters.js'
import { FULL, JOBS } from './family.js'
const MINUTE = 6e4, known_ = ({ coal, ...o }) => o // the man on the coal truck is not on foot: he goes with the truck
// how freely people go about it, in minutes. off: how much earlier or later they may leave home for a chance to talk. pause: the same for leaving wherever they are
const FREE = { ray: 95, irene: 80, ruth: 100, walt: 0, edith: 24, leo: 0, louise: 6, patty: 6, boss: 12, books: 25, candy: 6 }, PAUSE = { boss: 15, books: 20, leo: 95, carl: 22, frank: 25, anna: 45, dot: 14, helen: 15, stanley: 12, harold: 20, edith: 25 }
export const PACE = { eddie: .92, billy: .88, ray: .72, dot: .86, walt: .74, stanley: .84, gus: .78, helen: .88, anna: .8, joe: .82, frank: .8, tom: .92, betty: .88, harold: .76, leo: .78, carl: .76, margaret: .86, vic: .84, irene: .78, patty: .84, louise: .92, edith: .94, ruth: .78, al: .8, pete: .82, boss: .82, books: .8, candy: .92 }
export const NAMES = { eddie: 'Eddie', billy: 'Billy', ray: 'Ray & Duke', dot: 'Dot', walt: 'Walt', stanley: 'Stanley', gus: 'Gus', helen: 'Helen', anna: 'Anna', joe: 'Joe', frank: 'Frank', tom: 'Tom', betty: 'Betty', harold: 'Harold', leo: 'Leo', carl: 'Carl', margaret: 'Margaret', vic: 'Vic', irene: 'Irene', patty: 'Patty', louise: 'Louise', edith: 'Edith', ruth: 'Ruth', al: 'Al', pete: 'Pete', ...known_(FULL) }
export const TRADE = { eddie: 'paper boy', billy: 'Eddie’s little brother', ray: 'retired railroad man, and dog', dot: 'notions counter, Murphy’s', walt: 'on the beat', stanley: 'mailman', gus: 'runs the café', helen: 'waitress at the café', anna: 'baker', joe: 'grocer', frank: 'shoe store', tom: 'clerk, men’s wear', betty: 'soda counter, Feicht’s', harold: 'druggist, Feicht’s', leo: 'tailor', carl: 'cobbler', margaret: 'dresses Murphy’s windows', vic: 'miner', irene: 'Vic’s wife', patty: 'their girl, seven', louise: 'high-school girl', edith: 'schoolteacher', ruth: 'church organist', al: 'sign painter', pete: 'sign painter', ...known_(JOBS) }
export const FOLK = Object.keys(NAMES)

/** the longest that the first d metres of a way can take, in seconds: every signal just missed */
export const reach = (R, d, pace, stops = []) => d / pace / .94 + 8 + 66 * R.cross.filter((c) => c.wait < d).length + stops.reduce((a, s) => a + (s.at < d ? (s.for ?? 0) + 2.5 : 0), 0)
/** what somebody stops for along a way, always the same on the same walk */
export function stopsOf(who, step, id, R, at) {
  const roll = dice('regulars'), clear = (d) => !R.cross.some((c) => d > c.from - 3 && d < c.to + 2), stops = []
  if (who === 'ray') for (let i = 0, d = 9 + 10 * roll(id, 'first'); d < R.length - 6; i++, d += 16 + 16 * roll(id, i, 'gap')) if (clear(d) && stops.length < Math.floor(R.length / 22)) stops.push({ at: d, for: 3 + 5 * roll(id, i, 'for'), do: 'sniff', turn: roll(id, i, 'turn') * 2 - 1 })
  return stops
}

/** who has the paper corner that day: Eddie, or Billy, who fills in when Eddie has a cold and one day takes over */
export const boyOf = (B) => B.state.corner === 'billy' && !B.ill('billy') || B.ill('eddie') ? 'billy' : 'eddie'
/** Tom and Betty are away for a week when they marry */
export const honeymoon = (who, B, n) => (who === 'tom' || who === 'betty') && B.state.court.stage === 5 && n < B.state.court.since + 8
/** everybody's outings on day n: [hour, steps, { with }]. B: that day in the book. wet(h): is it raining at that hour */
function outings(n, B, wet, load) {
  const { md, date, week } = dateOf(n), roll = dice('day ' + n), S = B.state, sat = week === 6, sun = week === 0, hol = holiday(n), shut = sun || !!hol, late = week >= 5, close = late ? 21.05 : 17.6, cold = md > 1115 || md < 401, O = {}, lessons = school(n)
  const j = (who, h, spread) => h + spread * (2 * roll(who, h) - 1), go = (who, h, steps, more) => { if (B.ill(who) || honeymoon(who, B, n)) return; (O[who] ??= []).push({ at: h, steps, ...more, ...(more?.with && { with: more.with.filter((w) => !B.ill(w)) }) }) }, chance = (who, key, k) => roll(who, key) < k, pay = sat && (date > 7 && date < 15 || date > 21 && date < 29)
  // the paper corner. Whoever has it sells before school and after, longer on Saturdays, and the big Pittsburgh papers on Sunday mornings
  const boy = boyOf(B), till = (h, k) => `papers@${(h + .15 * (2 * roll(k) - 1)).toFixed(3)}`, morning = lessons ? 'alleyW' : 'alleyW'
  if (hol !== 'Christmas Day') { if (sun) go(boy, j(boy, 8.1, .1), ['northW>stand', till(12.5, 'bell'), 'stand>alleyW']); else { go(boy, j(boy, sat ? 7.4 : 6.5, .08), ['northW>stand', till(sat ? 12.1 : 8.15, 'bell'), 'stand>' + morning]); go(boy, j(boy, sat ? 15 : 15.5, .08), ['alleyW>stand', till(wet(17) ? 16.9 : sat ? 20.6 : 18.4, 'supper'), 'stand>alleyW']) } }
  if (S.corner === 'billy' && !shut) sat ? go('eddie', j('eddie', 8.3, .1), ['northW>grocer', 'shop@12.4', 'grocer>northW']) : lessons && go('eddie', j('eddie', 15.45, .08), ['alleyW>grocer', 'shop@18.05', 'grocer>northW'])
  // Ray and Duke, four times a day. A bad knee makes it a short one
  const selling = !B.ill(boy) && hol !== 'Christmas Day', bad = S.knee > .62, round = (h, spread, buys, long) => { const [a, b] = bad ? [Math.round(long[0] * .45), Math.round(long[1] * .5)] : long; go('ray', j('ray', h, spread), [...(buys ? ['alleyE>buy', 'buy:1.1-1.9', 'buy>west'] : ['alleyE>west']), wet(h + .2) ? 'away:2-3' : `away:${a}-${b}`, 'west>alleyE']) }
  round(sun ? 8.7 : sat ? 7.75 : 7.15, .1, selling, [9, 15]); round(12.75, .12, false, [6, 10]); round(17.35, .2, !sun && selling && !wet(17), [9, 14]); if (!bad || chance('ray', 'last', .5)) round(21.1, .15, false, [4, 7])
  if (!shut) {
    const bite = 12.05 + .1 * roll('hungry'), both = B.meets.some(([a, b]) => a === 'margaret' && b === 'dot'); go('dot', j('dot', 8.45, .06), ['east>murphyC', `work@${bite.toFixed(3)}`]); go('dot', bite, ['murphyC>feicht', 'lunch:26-34', 'feicht>murphyC'], { free: 14, ...(both && { with: ['margaret'] }) }); go('dot', bite + 1, [`work@${(close + .05 + .1 * roll('till')).toFixed(3)}`, 'murphyC>northE'], { from: 'murphyC' })
    // Margaret stays late on one evening a month, when the windows are done over, and goes across to look
    const dress = week === 2 && date < 8; go('margaret', j('margaret', 8.6, .08), ['northwest>murphyB', ...(dress ? ['dress@20.3', 'murphyB>look', 'look:2-4', 'look>murphyB', 'dress:14-22', 'murphyB>look', 'look:1.5-2.5', 'look>murphyB', 'dress:3-5'] : [`work@${(close + .1 + .12 * roll('coat')).toFixed(3)}`]), 'murphyB>northwest'])
    // the mail: twice a day, once on Saturday
    const post = (h) => go('stanley', j('stanley', h, .1), ['east>grocer', 'mail:.6-1.3', 'grocer>variety', 'mail:.5-1.1', 'variety>mens', 'mail:.6-1.2', 'mens>murphyC', 'mail:1-2.2', 'murphyC>mccroryA', 'mail:.6-1.4', 'mccroryA>feicht', 'coffee:3-7', 'feicht>west', 'away:18-26', 'west>shoes', 'mail:.6-1.2', 'shoes>east']); post(9.2); if (!sat) post(14.1)
    // Joe's crates go out in the morning, and in at night, or as soon as it rains
    let in_ = late ? 19.6 : 17.2; for (let h = 7.6; h < in_; h += .1) if (wet(h)) { in_ = h; break } const out = !wet(7.2) && in_ > 8 && (!cold || chance('joe', 'mild', .55))
    go('joe', j('joe', 6.85, .1), ['hill>grocer', ...(out ? ['work:12-18', ...[0, 1, 2].flatMap((i) => ['grocer>joe', `crate${i}:.3-.5`, 'joe>grocer', 'work:.5-1']), `work@${in_.toFixed(3)}`, ...[2, 1, 0].flatMap((i) => ['grocer>joe', `clear${i}:.2-.35`, 'joe>grocer', 'work:.4-.8'])] : []), `work@${(close + .25).toFixed(3)}`, 'grocer>hill'])
    const door = (h, a, b) => wet(h) || cold && chance('frank', 'inside' + h, .6) ? [] : [`work@${j('frank', h, .4).toFixed(3)}`, 'shoes>frank', `door:${a}-${b}`, 'frank>shoes'], noon = chance('frank', 'noon', .7) ? [`work@${j('frank', 12.5, .1).toFixed(3)}`, 'shoes>cafe', 'lunch:26-34', 'cafe>shoes'] : []
    go('frank', j('frank', 8.35, .06), ['east>shoes', ...(wet(8.7) ? [] : ['work:6-9', 'shoes>frank', 'sweep:4-7', 'frank>shoes']), ...door(10.6, 5, 10), ...noon, ...door(15.1, 5, 9), `work@${(close + .1).toFixed(3)}`, 'shoes>east'])
    if (n >= 250) { const home = B.home && late, meet = B.lunch; go('tom', j('tom', 7.95, .05), ['northE>mens', ...(wet(8.2) ? [] : ['work:4-6', 'mens>tom', 'sweep:5-9', 'tom>mens']), ...(meet ? [`work@${j('tom', 12.25, .08).toFixed(3)}`, 'mens>feicht', 'lunch:25-33', 'feicht>mens'] : []), `work@${(close + .08).toFixed(3)}`, ...(home ? ['mens>feicht', 'counter@22.05'] : ['mens>northE'])]); if (home) go('tom', 22.07, ['feicht>northeast'], { with: ['betty'] }) }
    go('betty', j('betty', 11.5, .06), ['northeast>feicht', `counter@22.08`, ...(B.home && late && !B.ill('tom') && n >= 250 ? [] : ['feicht>northeast'])])
    if (chance('leo', 'saturday', sat ? .5 : 1)) go('leo', j('leo', 7.9, .08), ['northW>tailor', ...(chance('leo', 'order', .75) ? [`work@${j('leo', 10.9, .35).toFixed(3)}`, 'tailor>mens', 'fitting:6-12', 'mens>tailor'] : []), `work@${(sat ? 13.1 : 17.3).toFixed(3)}`, 'tailor>northW'])
    go('carl', j('carl', 7.75, .06), ['hill>cobbler', ...(wet(10.2) ? [] : [`work@${j('carl', 10.2, .15).toFixed(3)}`, 'cobbler>carl', 'smoke:4-7', 'carl>cobbler']), `work@${j('carl', 11.95, .1).toFixed(3)}`, 'cobbler>murphyA', 'lunch:24-34', 'murphyA>cobbler', 'work@17.35', 'cobbler>hill'])
    go('anna', j('anna', 4.3, .06), ['alleyE>bakery', `work@${j('anna', 11.35, .12).toFixed(3)}`, 'bakery>northW'])
    if (!sat) { go('vic', j('vic', 5.5, .05), ['hill>northW']); go('vic', j('vic', 15.75, .1), ['northW>hill']) }
  }
  // Al and Pete, on the days when they paint the wall above the men's wear shop: in by the shop door, up the stairs and out on the roof
  const job = shift(n); if (job) go('al', 7.35, ['northE>mens', `wall@${(job.quit + LEAVE(job.last)).toFixed(4)}`, 'mens>northE'], { with: ['pete'], free: 0 })
  // the café opens on Sundays too, a little later
  if (hol !== 'Christmas Day') { go('gus', j('gus', sun ? 7.4 : 5.25, .05), ['alleyE>cafe', ...(wet(sun ? 8 : 5.9) ? [] : ['work:22-32', 'cafe>gus', 'sweep:5-9', 'gus>cafe']), ...(cold || wet(14.6) ? [] : [`work@${j('gus', 14.6, .3).toFixed(3)}`, 'cafe>gus', 'door:8-16', 'gus>cafe']), `work@${sun ? 14.6 : 19.3}`, 'cafe>alleyE']); if (!sun) go('helen', j('helen', 5.7, .05), ['hillE>cafe', `work@${j('helen', 14.05, .08).toFixed(3)}`, 'cafe>east']) }
  // the drugstore never shuts, so Harold goes home for supper and comes back
  go('harold', j('harold', sun ? 8.8 : 8.1, .06), ['west>feicht', `work@${j('harold', 17.4, .1).toFixed(3)}`, 'feicht>west', 'supper:50-65', 'west>feicht', 'work@22.2', 'feicht>west'])
  // Walt sees the children over in the morning and after school, and tries every shop door after closing
  if (lessons) { go('walt', 7.75, ['northeast>post', 'crossing@8.55', 'post>west', 'away:40-70', 'west>northeast']); go('walt', 15, ['northeast>post', 'crossing@15.8', 'post>northeast']) } go('walt', lessons ? 11 : j('walt', 10.1, .3), ['northeast>west', 'away:30-50', 'west>northeast'], { free: lessons ? 50 : 60 }); go('walt', j('walt', 13.6, .2), ['northeast>west', 'away:25-40', 'west>northeast'], { free: 45 }); go('walt', shut ? 20.6 : close + .55, ['east>door1', 'try:.15-.3', 'door1>door2', 'try:.2-.4', 'door2>door3', 'try:.15-.3', 'door3>door4', 'try:.15-.3', 'door4>door5', 'try:.15-.3', 'door5>door6', 'try:.15-.3', 'door6>west', 'away:14-22', 'west>northeast'])
  if (lessons) { go('edith', 7.5, week % 2 ? ['northE>alleyW', 'school@16.1', 'alleyW>feicht', 'errands:14-24', 'feicht>northE'] : ['northE>alleyW', 'school@16.1', 'alleyW>northE']); go('louise', j('louise', 7.8, .05), ['northeast>alleyW', 'school@15.27', 'alleyW>feicht', 'soda:35-55', 'feicht>northeast']); go('patty', j('patty', 7.95, .05), ['hillE>alleyW', 'school@15.4', 'alleyW>hillE']) }
  // no school in the summer: Louise still comes in for a soda, and Edith for her books
  if (!lessons && !hol && md > 610 && md < 905) { if (week === 2 || week === 5) go('louise', j('louise', 14.3, .3), ['northeast>feicht', 'soda:40-65', 'feicht>northeast']); if (week === 3) go('edith', j('edith', 10, .2), ['northE>west', 'library:30-45', 'west>northE']) }
  if (sat) go('edith', 10, ['northE>west', 'library:30-40', 'west>northE']); if (sat && !hol) go('louise', j('louise', 13.6, .3), ['northeast>murphyB', 'shopping:15-25', 'murphyB>feicht', 'soda:30-50', 'feicht>northeast'])
  if (sun) go('ruth', 9.6, ['east>west', 'church@12.2', 'west>east'], { free: 0 }); if ((week === 2 || sat) && !hol) go('ruth', j('ruth', 11, .4), ['east>west', 'errands:35-55', 'west>east']); if (week === 4 && !hol) go('ruth', j('ruth', 18.8, .06), ['east>west', 'practice:80-95', 'west>east'], { free: 0 })
  // Irene's marketing, and all of them in town on Saturday night. She stays in for two weeks when the baby comes
  const K = S.baby, lying = K.born !== null && n < K.born + 14 || K.due !== null && K.born === null && n > K.due - 6, kids = lessons ? ['mikey'] : ['patty', 'mikey']
  if (!lying && !shut && (week === 2 || week === 5)) go('irene', j('irene', chance('irene', 'after lunch', .5) ? 13.6 : 10.2, .15), week === 5 ? ['hillE>grocer', 'shopping:14-22', 'grocer>hillE'] : ['hillE>murphyC', 'shopping:14-22', 'murphyC>hillE'], { with: kids })
  if (lying && week === 5 && !shut) go('vic', 16.6, ['hill>grocer', 'shopping:8-12', 'grocer>hill'])
  if (sat && !hol && !B.ill('vic')) { const crowd = lying ? ['patty', 'mikey'] : ['irene', 'patty', 'mikey']; go('vic', j('vic', 18.6, .12), ['hillE>murphyC', `shopping:${pay ? '35-50' : '15-25'}`, 'murphyC>feicht', `soda:${pay ? '28-40' : '16-24'}`, 'feicht>hillE'], { with: crowd }) }
  // the Moores, who have the coal company. He has his coffee at the café on the way to the office, and on most days comes back up the street to see one load go down the chute
  if (!shut) { const V = chance('boss', 'look in', .8) && load?.(n, chance('boss', 'early', sat ? 1 : .5) ? 10.9 : 13.6), look = V && !V.supper && !wet(V.from + .1) ? [`work@${(V.from + .06 + .04 * roll('boss', 'then')).toFixed(3)}`, 'east>chute', 'watch:6-11', 'chute>east'] : []
    go('boss', j('boss', 6.75, .06), ['hillE>cafe', 'coffee:14-22', 'cafe>east', ...look, `work@${j('boss', sat ? 12.15 : 17.2, .08).toFixed(3)}`, 'east>hillE'])
    if (week === 1 || week === 3 || week === 5) go('books', j('books', 8.9, .08), ['hillE>east', `work@${j('books', 12.1, .1).toFixed(3)}`, 'east>hillE']); if (week === 4) go('books', j('books', 14.2, .25), ['hillE>murphyC', 'shopping:12-20', 'murphyC>feicht', 'coffee:18-28', 'feicht>hillE'])
    if (sat) go('candy', j('candy', 8.75, .05), ['hillE>murphyC', `work@${j('candy', 17.4, .05).toFixed(3)}`, 'murphyC>hillE']); if (week === 5) go('candy', j('candy', 18.75, .1), ['hillE>feicht', 'soda:55-80', 'feicht>hillE']) }
  if (lessons) go('candy', j('candy', 7.72, .04), ['hillE>alleyW', 'school@15.29', 'alleyW>hillE'])
  if (sun) { const well = ['boss', 'books', 'candy'].filter((w) => !B.ill(w)); if (well.length) go(well[0], j('boss', 10.5, .05), ['hillE>west', 'church@12.17', 'west>hillE'], { with: well.slice(1), free: 0 }) }
  if (B.stroll && !hol && !wet(14.5)) go('tom', j('tom', 14.4, .2), ['northeast>west', 'away:35-55', 'west>northeast'], { with: ['betty'] })
  return O
}

/** friends who stop to talk step a little to the side first: how much of that, d past the place */
export const asideAt = (d) => { const u = Math.max(0, Math.min(1, d < 0 ? (d + 4.5) / 3.3 : (5.5 - d) / 3.3)); return u * u * (3 - 2 * u) }
const STEPS = [0, .2, .4, .6, .8, 1, -.2, -.4, -.6, -.8].flatMap((a, _, l) => l.map((b) => [a, b])).sort((p, q) => Math.max(...p.map(Math.abs)) - Math.max(...q.map(Math.abs)) || Math.abs(p[0]) + Math.abs(p[1]) - Math.abs(q[0]) - Math.abs(q[1]) || q[0] + q[1] - p[0] - p[1])
/** Day n, worked out: { who: [leg …] } in order. A leg: { id, who, step, rest, start, end, was, with, by, meet }, in ms on the town's clock. W: the measured ways; stand, at: where along them; wet: rain by the hour */
export function today(n, B, W, { stand, at, wet, load }) {
  const start = EPOCH + n * DAY, noon = (h) => start + Math.round((h - DAWN) * HOUR), O = outings(n, B, wet, load), roll = dice('legs ' + n), T = {}, plan = {}
  const pace = (who, o) => Math.min(...[who, ...(o.with ?? [])].map((w) => PACE[w] ?? .7)) - (who === 'ray' ? .1 * B.state.knee : 0)
  for (const [who, list] of Object.entries(O)) plan[who] = list.sort((a, b) => a.at - b.at).map((o, i) => ({ ...o, hold: 0, legs: o.steps.map((s, k) => ({ step: s, key: `${n}-${who}-${i}-${k}` })) }))
  // from hours and minutes to the clock: each step begins when the one before it ends
  const list = (who, o) => plan[who][plan[who].indexOf(o) + 1]?.from // carries straight on
  const lay = (who) => { const legs = []; let free = 0; for (const o of plan[who]) { let t = Math.max(noon(o.at) + o.hold, free), was = o.from ? { step: '>' + o.from } : null; o.legs.forEach((l, k) => { const v = pace(who, o), R = W[l.step]; let end; if (l.step.includes('>')) { if (!R) throw new Error('no such way: ' + l.step); l.stops ??= stopsOf(who, l.step, l.key, R, at); if (l.meet) { const to = l.meet.until ?? 0; end = Math.max(to, t + 1000 * reach(R, l.meet.at, v, l.stops)) + 1000 * (reach(R, R.length, v, l.stops) - reach(R, l.meet.at, v, l.stops) + 12) } else end = t + 1000 * reach(R, R.length, v, l.stops) } else { const [, hour] = l.step.split('@'); if (hour) end = Math.max(t + 4 * MINUTE, noon(+hour) + (l.wait ?? 0)); else { const [a, b] = l.step.split(':')[1].split('-').map(Number); end = t + Math.round((a + (b - a) * roll(l.key)) * MINUTE) + (l.wait ?? 0) } }
      const leg = { id: l.key, who, step: l.step, rest: o.steps.slice(k + 1), start: Math.round(t), end: Math.round(end), was, pace: v, stops: l.stops, with: o.with, off: o.off, meet: l.meet, o, k }; legs.push(leg); was = { id: leg.id, step: leg.step, start: leg.start, leg }; t = Math.round(end) }); free = t + (list(who, o) ? 0 : 2 * MINUTE) } T[who] = legs }
  for (const who of Object.keys(plan)) lay(who)
  // friends whose ways cross today: one leaves a little earlier or later than usual, and they stop where they come close
  // where everybody of a party is, d along their way and o to the right of it; with a baby carriage, its two ends as well
  const row = (l) => { const all = [l.who, ...(l.with ?? [])], kids = all.some((w) => w === 'mikey' || w === 'patty') && all.length > 1, gap = kids ? .47 : .5, mid = (all.length - 1) / 2, o = all.map((_, j) => [(j - mid) * gap, 0, .42]); if (all.includes('irene') && B.state.baby.born !== null && n >= B.state.baby.born + 14) { const at = (all.includes('vic') ? 1 : 0) - mid; o.push([at * gap, .85, .5], [at * gap, 1.15, .5]) } return o }
  const spread_ = (l, d, o) => { const R = W[l.step], c = stand(R, d, o), x = Math.cos(c.d), y = Math.sin(c.d); return row(l).map(([r, f, w]) => [c.x + y * r + x * f, c.y - x * r + y * f, w]) }, apart = (P, Q) => { let least = 9; for (const p of P) for (const q of Q) least = Math.min(least, Math.hypot(p[0] - q[0], p[1] - q[1]) / Math.max(p[2], q[2])); return least }
  // two who mean to stop at u and v: how far each steps aside, so that they come, stand and go on without walking through one another. null: it cannot be done here
  const room = (p, q, u, v) => { const P = W[p.step], Q = W[q.step], a = (d, s) => s * asideAt(d), clear = (s, t, x, y) => apart(spread_(p, u + x, a(x, s)), spread_(q, v + y, a(y, t))) > 1.2
    const good = (s, t) => { const A = stand(P, u, s), Z = stand(Q, v, t), X = Z.x - A.x, Y = Z.y - A.y, far = Math.hypot(X, Y); if (far < .62 || far > 1.75 || beside(p, A, Z) || beside(q, Z, A)) return false; if (!clear(s, t, 0, 0)) return false; for (let x = .3; x < 4.6; x += .3) if (!clear(s, t, x, Math.max(0, x - .9)) || !clear(s, t, x, x) || !clear(s, t, x, 0) && x < 1.2 || x < 3.4 && !(clear(s, t, -x, -x) && clear(s, t, 0, -x) && clear(s, t, -x, 0))) return false; return [s, t] }
    for (const [s, t] of STEPS) { const g = good(s, t); if (g) return g } return null }
  const beside = (l, A, Z) => { if (!l.with?.length) return false; const X = Z.x - A.x, Y = Z.y - A.y; return !(Math.cos(A.d) * X + Math.sin(A.d) * Y > .6 || Math.sin(A.d) * X - Math.cos(A.d) * Y < -.45) }
  const late = (l) => MINUTE * (l.k ? PAUSE[l.who] ?? 8 : Math.max(l.o.free ?? FREE[l.who] ?? 0, 9)), soon = (l) => MINUTE * (l.k ? /@/.test(l.was?.step ?? '') ? PAUSE[l.who] ?? 0 : 0 : l.o.free ?? FREE[l.who] ?? 0), there = (l, d) => l.start + 1000 * reach(W[l.step], d, l.pace, l.stops), push = (l, ms) => { if (l.k) l.o.legs[l.k - 1].wait = (l.o.legs[l.k - 1].wait ?? 0) + ms; else l.o.hold += ms }
  for (const [a, b] of B.meets) { if (!T[a] || !T[b]) continue; let best = null; const may = []; const able = (l) => l.step.includes('>') && !/buy|stand/.test(l.step) && !T[l.who].some((o) => o.meet && o.start >= l.start)
    for (const p of T[a].filter(able)) for (const q of T[b].filter(able)) { if (Math.abs(p.start - q.start) > 120 * MINUTE) continue
      for (const [u, v] of close(W, p.step, q.step, stand)) { const tp = there(p, u), tq = there(q, v), gap = Math.abs(tp - tq), [first, second] = tp < tq ? [p, q] : [q, p]; let how = null; if (gap <= late(first)) how = [first, gap]; if (gap <= soon(second) && (!how || first.k)) how = [second, -gap]; if (!how || how[0].start + how[1] < noon(6.4)) continue; if ([[p, u], [q, v]].some(([l, d]) => l.stops?.some((s) => Math.abs(s.at - d) < 3))) continue; may.push({ gap, how, p, q, u, v }) } }
    may.sort((x, y) => x.gap - y.gap); for (const m of may.slice(0, 30)) { const side = room(m.p, m.q, m.u, m.v); if (side) { best = { ...m, side }; break } }
    if (!best) continue; const { p, q, u, v, how, side } = best, find = (l) => T[l.who].find((x) => x.id === l.id), A = stand(W[p.step], u, side[0]), Z = stand(W[q.step], v, side[1]), face = Math.atan2(Z.y - A.y, Z.x - A.x), lp = p.o.legs[p.k], lq = q.o.legs[q.k]
    push(...how); lay(a); lay(b); const tp = there(find(p), u), tq = there(find(q), v); if (Math.abs(tp - tq) > 25000) { push(how[0], -how[1]); lay(a); lay(b); continue }
    const until = Math.round(Math.max(tp, tq) + 1000 * (38 + 85 * roll(a, b, 'talk'))); lp.meet = { at: u, until, other: b, face, with: q.id, side: side[0] }; lq.meet = { at: v, until: until + 1300, other: a, face: face + Math.PI, with: p.id, side: side[1] }; lay(a); lay(b) }
  // those who are taken along
  for (const l of Object.values(T).flat()) for (const w of l.with ?? []) (T[w] ??= []).push({ ...l, by: l.who, who: w }); for (const k of Object.keys(T)) T[k].sort((x, y) => x.start - y.start)
  return T
}
// where two ways come within a step or so of each other, on open sidewalk that can be seen from up here
const pairs = new Map()
function close(W, a, b, stand) { const key = a + '|' + b; let o = pairs.get(key); if (o) return o; o = []; const A = W[a], Z = W[b], ok = (R) => { const l = []; for (let d = 4; d < R.length - 4; d += .5) if (R.sight?.[Math.round(d * 2)] !== '0' && !R.cross.some((c) => d > c.wait - 5 && d < c.to + 2.5)) { const p = stand(R, d); if (p.y > -50 && Math.hypot(p.x - NEWS.boy.x, p.y - NEWS.boy.y) > 2.6 && !Object.values(SPOTS).some((s) => Math.hypot(p.x - s.at.x, p.y - s.at.y) < 1.6)) l.push([d, p]) } return l }, P = ok(A), Q = ok(Z)
  for (const [u, p] of P) for (const [v, q] of Q) { const l = Math.hypot(p.x - q.x, p.y - q.y); if (l > .78 && l < 1.2) o.push([u, v]) } o = o.filter((_, i) => i % Math.ceil(o.length / 24) === 0); pairs.set(key, o); return o }
/** where somebody is during a stay: a spot on the street, or behind a door */
export const placeOf = (leg) => { const to = leg.was?.step.split('>')[1]; return to && (SPOTS[to] ? [SPOTS[to].at.x, SPOTS[to].at.y, 1] : PLACES[to] ? [...PLACES[to], 1.5] : null) }
export { school, holiday, dateOf }
