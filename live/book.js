// The town book, kept by Ordinary Hours. It opens on January 1, 1953 and never starts over: who has a cold, who ran into whom, who is courting, whose baby came.
// One short entry a day. Where everybody walks on a day is worked out from it in today.js, which never writes anything back, so the two always agree.
// Every visitor reads the same book. It follows from the seed alone: nothing is stored, and nobody can change it.
//
// BEFORE CHANGING A RULE once the painting is out: a change here rewrites every day since 1953 began. Save the book at that day first (book.save()), raise the revision, and carry on from there (book.migrate()).
import { createWorld, HOUR, DAY } from './vendor/ordinary-hours.js'
import { shift, job, ADS, adOf } from './wall.js'
import { WHO, FULL } from './family.js'
export { HOUR, DAY }
export const DAWN = 4 // a day runs from four in the morning to four in the morning
export const EPOCH = Date.UTC(2026, 0, 1) + DAWN * HOUR // 1953 fell on the same weekdays as 2026, and 1954 as 2027
/** which day of the book a moment falls on */
export const dayAt = (ms) => Math.floor((ms - EPOCH) / DAY)
export const dateOf = (n) => { const d = new Date(EPOCH + n * DAY), m = d.getUTCMonth() + 1, date = d.getUTCDate(); return { y: d.getUTCFullYear(), m, date, week: d.getUTCDay(), md: m * 100 + date } }
const at = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) + DAWN * HOUR - EPOCH) / DAY)

// the days when the shops stay shut: New Year, Decoration Day, the Fourth, Labor Day, Thanksgiving, Christmas
export const holiday = (n) => { const { md, m, date, week } = dateOf(n); return md === 101 ? 'New Year’s Day' : md === 530 ? 'Decoration Day' : md === 704 ? 'the Fourth of July' : m === 9 && week === 1 && date < 8 ? 'Labor Day' : m === 11 && week === 4 && date > 21 && date < 29 ? 'Thanksgiving' : md === 1225 ? 'Christmas Day' : null }
/** no school: summer until Labor Day, holidays, the day after Thanksgiving, and Christmas Eve to New Year's Day */
export const school = (n) => { const { md, m, date, week } = dateOf(n); if (week === 0 || week === 6 || holiday(n) || md > 607 && md < 901 || md > 1223) return false; if (m === 9 && date < 7 && (date - week) < 1) return false; return !(m === 11 && week === 5 && holiday(n - 1)) }

// who stops to talk with whom, and how often on a day when both are about
export const FRIENDS = [['ray', 'carl', .3], ['ray', 'stanley', .5], ['ray', 'walt', .3], ['ray', 'helen', .3], ['ray', 'irene', .45], ['ray', 'ruth', .55], ['ray', 'leo', .15], ['ray', 'anna', .3], ['walt', 'stanley', .3], ['walt', 'louise', .2], ['walt', 'ruth', .5], ['walt', 'carl', .2], ['walt', 'dot', .25],
  ['stanley', 'leo', .35], ['stanley', 'irene', .45], ['stanley', 'ruth', .45], ['helen', 'irene', .5], ['frank', 'leo', .4], ['anna', 'carl', .2], ['irene', 'ruth', .55], ['edith', 'louise', .3], ['patty', 'louise', .3], ['margaret', 'dot', .5], ['walt', 'al', .7],
  ['ray', 'boss', .25], ['stanley', 'boss', .3], ['walt', 'boss', .2], ['books', 'ruth', .4], ['books', 'irene', .35], ['candy', 'louise', .35], ['candy', 'patty', .25]]
// who is about on which days: n is the day of the book, w the day of the week
const weekly = (...d) => (n, w) => d.includes(w), ABOUT = { stanley: weekly(1, 2, 3, 4, 5, 6), irene: weekly(2, 5), ruth: weekly(2, 6), helen: weekly(1, 2, 3, 4, 5, 6), frank: weekly(1, 2, 3, 4, 5, 6), leo: weekly(1, 2, 3, 4, 5), carl: weekly(1, 2, 3, 4, 5, 6), anna: weekly(1, 2, 3, 4, 5, 6), dot: weekly(1, 2, 3, 4, 5, 6), margaret: weekly(1, 2, 3, 4, 5, 6), edith: (n, w) => w === 6 || school(n), louise: (n, w) => w === 6 || school(n), patty: (n) => school(n), harold: (n) => school(n), al: (n) => !!shift(n), boss: weekly(1, 2, 3, 4, 5, 6), books: weekly(1, 3, 4, 5), candy: (n, w) => w === 6 || school(n) }
const about = (who, n) => { const w = dateOf(n).week; return !(holiday(n) && who !== 'ray' && who !== 'walt') && (ABOUT[who]?.(n, w) ?? true) }
// who can catch a cold, and who minds the shop then
const COVER = { dot: 'Margaret', margaret: 'Dot', gus: 'Helen', helen: 'Gus', anna: null, joe: 'his wife', frank: null, tom: null, betty: 'Harold', harold: 'Betty', leo: null, carl: null, stanley: 'the other mailman', walt: 'the chief', edith: 'a substitute', ruth: 'her sister', vic: null, irene: null, louise: null, patty: null, eddie: 'Billy', ray: null, boss: WHO.books, books: WHO.boss, candy: null }
const HIS = { dot: 0, margaret: 0, helen: 0, anna: 0, betty: 0, edith: 0, ruth: 0, irene: 0, louise: 0, patty: 0 }, cap = (s) => s[0].toUpperCase() + s.slice(1), called = (who) => FULL[who] ?? cap(who)

export function openBook(checkpoint) {
  return createWorld({
    seed: 'Punxsutawney, 1953', epoch: EPOCH, maxSteps: 3e6, checkpoints: { key: 'punxsutawney/book', revision: '2' }, ...(checkpoint && { checkpoint }),
    initial: { ill: {}, ties: {}, last: {}, corner: 'eddie', knee: .4, court: { stage: 0, lunches: 0, walks: 0, strolls: 0, since: null }, baby: { due: null, born: null, name: null }, news: [] },
    // once a day, at four in the morning
    plan({ day: n, state: S, random, pick, after }) {
      const { y, m, md, week } = dateOf(n), cold = md > 1115 || md < 401, shut = week === 0 || !!holiday(n), well = (who) => !(S.ill[who] > n), tell = (who, text) => { S.news.push({ n, who, text }); if (S.news.length > 40) S.news.shift(); after('news', 0, { who, text }) }
      // colds: three to six days in bed, and seldom two in a month
      for (const who of Object.keys(COVER)) { if (S.ill[who] !== undefined && S.ill[who] + 25 > n) continue; if (random('cold ' + who) >= (cold ? .011 : .0035)) continue; S.ill[who] = n + 3 + Math.floor(4 * random('long ' + who)); tell(who, `${called(who)} is home with a cold.${COVER[who] ? ` ${cap(COVER[who])} is filling in.` : ''}`) }
      // Ray's knee does not like the cold
      S.knee = Math.max(0, Math.min(1, S.knee + ((md > 1110 || md < 315 ? .8 : md < 501 || md > 1001 ? .35 : .05) - S.knee) * .06 + .12 * (random('knee') - .5)))
      // who runs into whom today. Friends who have not met for a while are likelier to stop
      for (const [a, b, often] of FRIENDS) { if (!well(a) || !well(b) || !about(a, n) || !about(b, n)) continue; const k = a + '+' + b, ago = Math.min(21, n - (S.last[k] ?? n - 7)); if (random('meet ' + k) < often * (.6 + ago / 14)) { S.ties[k] = (S.ties[k] ?? 0) + 1; S.last[k] = n; after('meet', 1, { a, b }) } }
      // Tom, the new clerk at the men's wear shop, and Betty at the soda counter
      const C = S.court, both = well('tom') && well('betty') && !shut, on = (stage, text, who = 'tom') => { C.stage = stage; C.since = n; tell(who, text) }
      if (C.stage === 0 && n >= at(2027, 1, 4) && both) on(1, 'Tom went to the drugstore for lunch and sat at Betty’s end of the counter.')
      else if (C.stage === 1 && C.lunches >= 24 && md > 310 && week === 5 && both && random('ask') < .4) on(2, 'Tom waited until closing and walked Betty home.')
      else if (C.stage === 2 && C.walks >= 12 && md > 515 && week === 0 && random('sunday') < .5) on(3, 'Tom and Betty went walking on a Sunday afternoon.')
      else if (C.stage === 3 && C.strolls >= 9 && md > 920 && week === 6 && both && random('ring') < .5) on(4, 'Betty is wearing a ring. Tom asked her on Saturday night.', 'betty')
      else if (C.stage === 4 && n - C.since > 200 && m === 6 && week === 6) on(5, 'Tom and Betty were married this morning.')
      if (C.stage && both && random('lunch') < Math.min(.92, .35 + .012 * C.lunches)) { C.lunches++; after('lunch', 2) }
      if (C.stage > 1 && C.stage < 5 && both && week > 4 && random('home') < .8) { C.walks++; after('home', 2) }
      if (C.stage > 2 && week === 0 && well('tom') && well('betty') && (C.since === n || random('stroll') < .8)) { C.strolls++; after('stroll', 2) }
      // Vic and Irene: there will be three of them holding on to the carriage
      const K = S.baby; if (K.due === null && n === at(2027, 1, 18)) { K.due = at(2027, 4, 12) + Math.floor(16 * random('due')); tell('irene', 'Irene and Vic are expecting in the spring.') }
      if (K.due !== null && K.born === null && n >= K.due) { K.born = n; K.girl = random('girl') < .5; K.name = K.girl ? pick('name', ['Rosemary', 'Carol', 'Linda', 'Susan']) : pick('name', ['Michael', 'Stephen', 'Frankie', 'Paul']); tell('vic', `Vic and Irene had a ${K.girl ? 'girl' : 'boy'}, ${K.name}. Everybody is well.`) }
      // Eddie turns fourteen in July and hands the corner to his little brother when school starts
      if (n === at(2027, 7, 14)) tell('eddie', 'Eddie turned fourteen today.')
      if (S.corner === 'eddie' && n >= at(2027, 9, 1) && school(n)) { S.corner = 'billy'; tell('billy', 'Billy has the paper corner now. Eddie is working for Joe at the grocery after school.') }
      // the wall above the men's wear shop
      const today = shift(n), done = shift(n - 1); if (today?.first) tell('al', 'Al and Pete are back on the wall over the men’s wear shop. The old ad is coming off.'); if (done?.last) tell('al', `There is a new ad on the wall over the men’s wear shop, for ${ADS[adOf(done.job)].for}.`)
      if (y === 2026 && md === 908) tell('tom', 'There is a new clerk at the men’s wear shop. His name is Tom.')
    },
    rules: { news: {}, meet: {}, lunch: {}, home: {}, stroll: {} }
  })
}
/** one day of the book: how things stand that morning, and what the day brings */
export class Book {
  constructor(checkpoint) { this.world = openBook(checkpoint); this.days = new Map() }
  day(n) { let d = this.days.get(n); if (d) return d; const q = Math.max(0, n), from = EPOCH + q * DAY, state = this.world.at(from + 10).state, has = {}, meets = [], news = []; if (n >= 0) for (const e of this.world.events(from, from + DAY)) if (e.type === 'meet') meets.push([e.data.a, e.data.b]); else if (e.type === 'news') news.push(e.data); else has[e.type] = true
    if (this.world.save && q % 30 === 0) this.world.save(); d = { n, state, meets, news, ...has, ill: (who) => state.ill[who] > n }; this.days.set(n, d); if (this.days.size > 40) this.days.delete(this.days.keys().next().value); return d }
}
