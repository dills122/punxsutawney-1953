// The very first thing the page does, long before the big scripts are here: find out which moment is asked for, and hang up a finished painting of it (kit/page/opening). main.js goes on from there
import { Clock, wall } from './clock.js'
import { SEASONS, seasonOn } from './season.js'
import { wanted } from './wish.js'
import { glimpse } from './glimpse.js'
import { needs, names } from './needs.js'
import { Files } from './kit/page/opening/files.js'
import { Opening } from './kit/page/opening/opening.js'
import list from './data/files.js'
// a season change leaves a note of what was asked for; without one, and without anything in the address, the page is live
let note = null; try { note = sessionStorage.getItem('punxsutawney-visit'); sessionStorage.removeItem('punxsutawney-visit') } catch {}
export const q = new URLSearchParams(note ?? location.search), still = q.has('still'), clock = new Clock(), first = wanted(q, clock.all), time = still && SEASONS[q.get('season')] ? q.get('season') : seasonOn(first.all ?? clock.all)
if (!still && (first.all !== null || first.sky !== 'any')) clock.visit(first.all ?? clock.all, true)
export const canvas = document.querySelector('canvas'), files = new Files({ id: 'punxsutawney-1953', list }), need = needs(time, q.get('plate') ?? undefined)
/** how the painting opens; the tools (?still) do without */
export const opening = still ? null : new Opening({ files, canvas, tones: list.tones, style: q.get('opening') ?? 'painted', picture: () => glimpse(clock.mode === 'live' ? wall(Date.now()) : clock.all, first.sky),
  words: { opening: 'Downtown Punxsutawney is opening', slow: 'The street is still on its way.', still: 'The street is standing still today.', lost: 'The painting did not arrive.' } })
/** once the picture can be seen, or half a second later. It is small; everything else that has to come would only hold it up */
export const hung = opening?.hang([...names(need).first, ...names(need).then])
