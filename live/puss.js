// Boots, the shoe store's cat: her places and her habits. cat.js says how she moves. Ginger, with four white paws, which is how she got the job. She has the mailbox from about the time the store opens, and from up there she keeps an eye on the pigeons across the street.
import { Cat, Ways } from './cat.js'
import { sunTimes } from './clock.js'
import { weather, seasonOn } from './season.js'
import { height } from './spots.js'
const on = (x, y) => [x, y, height(x, y)]
// the door of the store lies past the right edge of the picture, so she comes and goes there unseen
const WAYS = new Ways({
  home: on(-12.8, 13.7), sill: on(-11.5, 13.75), door: on(-10.6, 13.5), by: on(-8.25, 12.55), box: [-7.45, 12.5, 1.395], curb: on(-7.3, 11.1), turn: on(-9.7, 13.02), glass: on(-9.8, 11.95), mid: on(-9.6, 11.4), sun: on(-10.45, 10.5) },
[['home', 'sill'], ['sill', 'door'], ['door', 'turn'], ['turn', 'by'], ['turn', 'glass'], ['by', 'box'], ['by', 'curb'], ['glass', 'mid'], ['mid', 'by'], ['mid', 'sun'], ['mid', 'curb'], ['glass', 'sun']], (x, y) => height(x, y))
const mild = (k) => (all) => seasonOn(all) === 'winter' ? 0 : k
const SPOTS = { home: { f: 0, nap: 1, out: true }, box: { f: -Math.PI / 2, sit: -.5, nap: .55 }, curb: { f: -.2, nap: 0 }, glass: { f: -1.5, sit: -.35, nap: mild(.35) }, sun: { f: -.9, sit: -.6, nap: mild(.7) } }
export const HOME = WAYS.nodes.home
export const puss = (sky) => new Cat({ ways: WAYS, spots: SPOTS, looks: { k: 1.12 }, plan: (n, go, roll) => { const d = n * 24, all = (h) => d + h, wet = (h) => { const w = weather(seasonOn(all(h)), all(h), sky()); return (w.rain ?? 0) + (w.snow ?? 0) > .03 }, cold = seasonOn(all(12)) === 'winter', { set } = sunTimes(d + 12), down = set - d
  let h = 8.7 + .8 * roll('up'); const bed = roll('late') < .6 ? 21.3 + 1.6 * roll('bed') : 17.2 + roll('bed'), lunch = 12.2 + .8 * roll('lunch'); let fed = false
  for (let i = 0; h < bed; i++) { if (wet(h) || wet(h + .2)) { go('home', h); h += .35; continue }
    if (!fed && h > lunch) { fed = true; go('home', h); h += .4 + .3 * roll('ate'); continue }
    const r = roll('where', i), k = h > down ? r < .6 ? 'box' : r < .8 ? 'curb' : 'glass' : r < .5 ? 'box' : r < .72 ? 'sun' : r < .88 ? 'glass' : 'curb'; let stay = (k === 'curb' ? .15 : .35) + (k === 'box' ? .9 : .5) * roll('stay', i); if (cold) { stay *= .5; if (roll('in', i) < .5) { go('home', h); h += .5 } }
    for (let q = 0; q < stay; q += .1) if (wet(h + q)) { stay = Math.max(.1, q - .15); break }
    h = Math.max(h + stay, go(k, h) + .15) }
  go('home', h) } })
const SAYS = { box: ['Boots is asleep on the mailbox. The mail can wait.', 'Boots is on the mailbox, keeping an eye on the pigeons.'], curb: ['', 'Boots is at the curb. She never crosses.'], glass: ['Boots is asleep under the shoe store window.', 'Boots is minding the shoe store window.'], sun: ['Boots has found the sunny side of the store.', 'Boots is sitting by the corner, sizing everybody up by their shoes.'] }
/** for the daybook, as the regulars do it */
export const tell = (cat, all) => { const q = cat.at(all), name = 'Boots'; if (q.out) { const n = cat.next(all); return { name, says: 'Boots is inside, asleep among the shoe boxes.', near: [-10.9, 12.9, .6], back: n && (n[0] + 8 / 3600) * 36e5 } }
  return { name, says: (q.go ?? 0) > 0 || q.air ? 'Boots is on her rounds.' : SAYS[q.k][q.L > .5 ? 0 : 1] || SAYS[q.k][1], near: [q.x, q.y, q.z + .15] } }
