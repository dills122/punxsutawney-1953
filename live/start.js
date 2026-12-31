// The very first thing the page does, long before the big scripts are here: find out which moment is asked for, and hang up a finished painting of it. main.js goes on from there
import { Clock } from './clock.js'
import { SEASONS, seasonOn } from './season.js'
import { wanted } from './wish.js'
import { glimpse } from './glimpse.js'
// a season change leaves a note of what was asked for; without one, and without anything in the address, the page is live
let note = null; try { note = sessionStorage.getItem('punxsutawney-visit'); sessionStorage.removeItem('punxsutawney-visit') } catch {}
export const q = new URLSearchParams(note ?? location.search), still = q.has('still'), clock = new Clock(), first = wanted(q, clock.all), time = still && SEASONS[q.get('season')] ? q.get('season') : seasonOn(first.all ?? clock.all)
/** once that painting hangs, or half a second later. It is small; everything else that has to come would only hold it up */
export const hung = still ? null : new Promise((ok) => { const name = `data/stills/${glimpse(first.all ?? clock.all, first.sky)}`, img = document.querySelector('#still'); document.querySelector('#first').style.backgroundImage = `url(${name}-s.webp)`; img.onload = () => { img.className = 'here'; ok() }; img.onerror = ok; img.src = name + '.webp'; setTimeout(ok, 500) })
