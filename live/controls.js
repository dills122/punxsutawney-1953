// Everything around the picture: live and visits, the track of the day, the daybook, sound, and leaning in. It opens live and comes back to it.
import { Clock, dayOf, hourOf, keyOf, fromKey, timeLabel, dateLabel, sunTimes, yearOf } from './clock.js'
import { View } from './view.js'
import { seasonOn, stormy, foggy } from './season.js'
import { phase, moments, SCENES, sceneAt, CLUB_TIME } from './daybook.js'
import { bigHog, payOf } from './hours.js'
import { listen } from './listen.js'
import { FOLK } from './today.js'
import { dayName } from './words.js'
import { dayAt } from './book.js'
import { ladder, Pace, SLIDES } from './pace.js'
const $ = (s) => document.querySelector(s), el = (tag, text, more = {}) => Object.assign(document.createElement(tag), { textContent: text, ...more }), hours = (s) => { const [h, m = 0] = String(s).split(':').map(Number); return h + m / 60 }
const PLAY = 'M5 2l13 8-13 8z', HOLD = 'M4 3h4v14H4zm8 0h4v14h-4z', PEOPLE = [...FOLK, 'coal'], NOTE = 'punxsutawney-visit'
// a day to come by its name: a weekday while that is clear, then the date
const later = (h, now) => { const days = (dayOf(h) - dayOf(now)) / 24; return days < 2 ? null : days < 7 ? weekday(h) : dayName(dayAt((dayOf(h) + 12) * 36e5)) }
const weekday = (h) => new Date(h * 36e5).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })
/** the address of a moment: which hour, weather and season somebody asks for; nothing at all means live */
export function wanted(q, now) {
  const date = q.get('date') ? fromKey(q.get('date')) : null, season = q.get('season'), fits = (a) => !season || seasonOn(a) === season, o = { sky: ['clear', 'falling', 'mist', 'storm'].includes(q.get('sky')) ? q.get('sky') : 'any', all: null }
  let d = date ?? dayOf(now); if (date === null && !fits(d)) { const y = keyOf(now).slice(0, 4); d = fromKey(y + ({ summer: '-07-11', autumn: '-10-17', winter: '-12-19' }[season] ?? keyOf(now).slice(4))) }
  if (q.has('at') || d !== dayOf(now)) o.all = d + (q.has('at') ? hours(q.get('at')) : hourOf(now)); return o
}
export function open({ q, clock, first, season, canvas, stage, regulars, cast, resize, draw, setSky, prepare, rest }) {
  const view = new View(), ears = listen(season), winter = season === 'winter', book = $('#daybook'), slider = $('#time'), tale = $('#tale'), calm = matchMedia('(prefers-reduced-motion: reduce)'); let sky = first.sky, stale = 0, turning = 0
  if (q.has('t')) clock.t = +q.get('t'); if (first.all !== null || sky !== 'any') clock.visit(first.all ?? clock.all, true); if (q.has('rate')) { clock.visit(clock.all, true); clock.rate = +q.get('rate') } if (calm.matches) clock.pause()

  // --- going to another moment. A small step just happens; a jump fades out and in; another season is another picture, so the page opens again in it
  const fade = (go) => { document.body.classList.add('away'); clearTimeout(turning); turning = setTimeout(() => { go(); stale = 1e9; turning = setTimeout(() => document.body.classList.remove('away'), 260) }, 620) }
  const reopen = (ask) => { ears.fade(); const p = new URLSearchParams(ask); if (ears.on) p.set('sound', 1); if (whom) p.set('who', whom); document.body.classList.add('away'); setTimeout(() => { try { sessionStorage.setItem(NOTE, p); location.replace(location.pathname) } catch { location.replace('?' + p) } }, 620) }
  const go = (all, { air = sky, who, look, play = clock.running || !calm.matches } = {}) => { if (who !== undefined) meet(who, true); if (seasonOn(all) !== season) return reopen({ date: keyOf(all), at: hourOf(all).toFixed(4), sky: air, ...(look && { look: look.map((v) => v.toFixed(3)) }) }); fade(() => { if (air !== sky) setSky(sky = air); clock.visit(all, play); if (look) aim(look); told() }) }, aim = ([cx, cy, h]) => { view.goal = { cx, cy, h }; view.hold(); lens() }
  const live = () => { const now = new Clock().all; if (seasonOn(now) !== season) return reopen({}); if (location.search) history.replaceState(null, '', location.pathname); const back = () => { if (sky !== 'any') setSky(sky = 'any'); clock.live(); told() }; clock.mode === 'live' ? back() : fade(back) }
  // Select the town's real visits. Reload only when its seasonal plate changes.
  const listenAt = $('#listenAt')
  const presets = [
    ['Live in town', null],
    ['Groundhog Day · The club comes by', 'hog', CLUB_TIME, 'clear'],
    ['Easter Sunday · Church bells', 'easter', 10.905, 'clear'],
    ['May · Morning rush', '05-12', 8.05, 'clear'],
    ['July · Noon on Mahoning', '07-11', 11.999, 'clear'],
    ['July · Saturday shopping', '07-11', 18.4, 'clear'],
    ['September · Coal delivery', '09-15', 13.78, 'clear'],
    ['June · Groundhog Festival banners', '06-29', 11.2, 'clear'],
    ['Fourth of July · Fireworks', '07-04', 21.752, 'clear'],
    ['July · Thunderstorm', 'storm', 0, 'any'],
    ['October · Morning fog', 'fog', 0, 'any'],
    ['October · Leaving work', '10-16', 17.15, 'clear'],
    ['October · Wet pavement', '10-16', 17.15, 'falling'],
    ['December · Snow and lights', '12-19', 17.3, 'falling'],
    ['New Year’s Eve · Midnight', '12-31', 23.988, 'clear'],
    ['July · Payday Saturday night', 'payday', 20.3, 'clear'],
    ['July · After midnight', '07-11', 2.25, 'clear']
  ]
  presets.forEach(([name],i)=>listenAt.add(new Option(name,i)))
  listenAt.onchange=()=>{
    if(listenAt.value==='')return
    const [,md,h,air]=presets[Number(listenAt.value)]
    listenAt.value=''
    if(!md){live();return}
    let day=md==='hog'?bigHog(clock.all):md==='easter'?dayOf(sceneAt(SCENES[1],clock.all)):md==='payday'?payOf(clock.all):md==='storm'?stormy(clock.all):md==='fog'?foggy(clock.all):fromKey(keyOf(clock.all).slice(0,5)+md)
    // Preserve the intended day of the week when the real calendar rolls over.
    if(md==='07-11')day+=24*((6-new Date(day*36e5).getUTCDay()+7)%7)
    if(['05-12','09-15','10-16'].includes(md))while([0,6].includes(new Date(day*36e5).getUTCDay()))day+=24
    const delivery=md==='09-15'&&regulars.traffic.visit(day+h)
    const at=delivery?delivery.from+.16:day+h
    go(at,{air,play:true,who:null,look:delivery?[.599,.408,.32]:[8/9,.5,1]})
  }
  const watch = () => { if (clock.mode === 'day') { clock.visit(clock.all, true); return told() } const was = { mode: clock.mode, all: clock.all, running: clock.running }; fade(() => { clock.watch(() => { told(); setTimeout(() => { if (clock.mode !== 'visit' || Math.abs(clock.all - clock.end) > .02) return; was.mode === 'live' ? live() : go(was.all, { play: was.running }) }, 2600) }); told() }) }
  const pause = () => { clock.pause(); told() }

  // --- the words and the track
  let day = null, minute = '', cue = ''; const told = () => { stale = Math.max(stale, 40); const tour = clock.mode === 'day'; $('#pause').setAttribute('aria-label', clock.running ? 'Pause' : 'Play'); $('#toggle').setAttribute('d', clock.running ? HOLD : PLAY); $('#live').setAttribute('aria-pressed', clock.mode === 'live'); $('#tour').setAttribute('aria-pressed', tour); $('#tour span').textContent = tour ? 'Stay here' : 'Watch a day'; $('#tour').setAttribute('aria-label', tour ? 'Stay here' : 'Watch a day'); $('#tour').title = tour ? 'Stay at this hour' : 'Watch a day in 90 seconds'; $('#place').textContent = tour ? 'A day in town' : 'Punxsutawney, PA' }
  const show = () => { const { all } = clock, d = dayOf(all), s = timeLabel(all); if (d !== day) { day = d; const { rise, set } = sunTimes(d), at = (h) => (h - d) / 24 * 100 + '%'; $('#date').textContent = dateLabel(all); $('#year').textContent = yearOf(all); document.title = `Punxsutawney, ${yearOf(all)}`; slider.parentElement.style.setProperty('--from', at(rise)); slider.parentElement.style.setProperty('--to', at(set)) } if (s !== minute) { minute = s; $('#stamp').value = s; slider.value = Math.floor(hourOf(all) * 60 + 1e-6); slider.setAttribute('aria-valuetext', s + ' in Punxsutawney') } const p = whom ? names[whom] ?? '' : phase(all, stage.D); if (p !== cue) $('#phase').textContent = cue = p }
  const lens = () => { $('#magnification').textContent = view.percent + '%'; $('#closer').disabled = view.close; $('#wider').disabled = view.out; $('#center').disabled = view.out && !whom; stale = Math.max(stale, 40) }
  slider.addEventListener('input', () => { clock.visit(dayOf(clock.all) + slider.valueAsNumber / 60); told() })

  // --- the people to get to know: pick one to lean in and keep them company
  const names = {}; let everyone = false, whom = null, lean = false, line = '', soon = 0, checked = -1e9, near = null
  const meet = (who, sure) => { if (!who || who === whom && !sure) { if (whom) view.home(); return leave() } whom = who; lean = true; checked = -1e9; line = ''; tale.textContent = ''; lens(); stale = 90 }, leave = () => { whom = null; line = ''; tale.textContent = ''; lens() }
  const company = (ms) => { if (!whom) return; if (ms - checked > 400) { checked = ms; const o = regulars.tell(whom, clock.all), s = o.says + (o.back ?? '') + (o.more ?? ''); names[whom] = o.name; near = o.near; const sells = /^(eddie|billy)$/.test(whom) && !o.back && regulars.out()?.boy; if (s !== line) { line = s; tale.textContent = o.says; if (o.more) tale.append(' ', el('small', o.more)); if (o.back) { const h = o.back / 36e5, b = el('button', `Look in ${later(h, clock.all) ?? ''}${later(h, clock.all) ? ' ' : ''}at ${timeLabel(h)}`); b.addEventListener('click', () => go(o.back / 36e5 + 1 / 600, { who: whom })); tale.append(' ', b) } if (sells) { const b = el('button', 'Read the Lantern'); b.addEventListener('click', () => pick()); tale.append(' ', b) } tale.classList.add('fresh'); clearTimeout(soon); soon = setTimeout(() => tale.classList.remove('fresh'), 8000) } }
    const p = regulars.places[whom] ?? near; if (p) { if (lean) { view.goal.h = Math.min(view.goal.h, whom === 'coal' ? .2 : .13); lean = false } [view.goal.cx, view.goal.cy] = stage.whereabouts(p); view.hold(); lens() } }

  // --- the Lantern, the town's weekly paper. It is fetched when somebody first asks for it, and opens at the issue that is out at the hour shown
  let press = null, paper = null; const reading = () => book.open || !!paper?.open, desk = () => press ??= import('./lantern.js').then((m) => { paper = m.lantern({ regulars, season: seasonOn, now: () => clock.all, live: () => new Clock().all, closed: () => reveal(), visit: (all, { who, shot }) => { if (!who && whom) leave(); go(all, { who, air: 'any', look: shot ? [...(shot.spot ? stage.whereabouts(shot.spot) : [shot.cx, shot.cy]), shot.h] : who ? undefined : [1.78 / 2, .5, 1] }) } }); return m }).catch((e) => { press = null; console.warn(String(e)) })
  const pick = (k) => { ears.panel(false); book.close(); desk().then(() => paper?.read(k)) }, headline = () => { $('#read small').textContent = 'Every Thursday, five cents'; desk().then((m) => { if (!m) return; const f = m.front(regulars, clock.all); $('#read small').textContent = `No. ${f.k}: ${f.head}` }) }; for (const k of ['#paper', '#read']) $(k).addEventListener('click', () => pick())

  // --- the daybook
  const row = (title, right, small) => { const b = el('button', ''), l = el('span', title); if (small) l.append(el('small', small)); b.append(l, el('time', right)); return b }
  const fill = () => { const { all } = clock; $('#visit').value = keyOf(all); $('#weather').value = sky
    // whoever is out on the street comes first, then whoever is next to be seen; the rest of the town is one click further
    const soonest = (o, k) => o.back ?? (o.near || regulars.places[k] || k === 'coal' ? 1 : 1e15), day_ = dayOf(all), when = (o, k) => { if (!o.back) return soonest(o, k) === 1 ? 'Now' : ''; const h = o.back / 36e5; return later(h, all) ?? timeLabel(h) }, known = PEOPLE.map((k) => [k, regulars.tell(k, all)]).filter(([k, o]) => k !== 'billy' || o.back || regulars.places.billy).sort((a, b) => soonest(a[1], a[0]) - soonest(b[1], b[0])), few = everyone ? known : known.filter(([k], i) => i < 6 || k === whom), rest = el('button', everyone ? 'Fewer people' : `Everybody in town (${known.length})`, { className: 'more' }); rest.addEventListener('click', () => { everyone = !everyone; fill() })
    $('#folk').replaceChildren(...few.map(([k, o]) => { const b = row(o.trade ? `${o.name}, ${o.trade}` : o.name, whom === k ? 'Step back' : when(o, k), o.says); names[k] = o.name; b.setAttribute('aria-pressed', whom === k); b.addEventListener('click', () => { book.close(); if (whom === k) meet(null); else if (o.back) go(o.back / 36e5 + 1 / 600, { who: k }); else meet(k) }); return b }), rest)
    const { B, n } = regulars.read(all), news = B.state.news.filter((x) => x.n <= n && (/ with a cold/.test(x.text) ? B.ill(x.who) : x.n > n - 120)).slice(-4).reverse(); $('#news').hidden = !news.length; $('#news').replaceChildren(el('h3', 'Lately in town'), ...news.map((x) => { const p = el('p', x.text); p.prepend(el('time', dayName(x.n))); return p }))
    $('#moments').replaceChildren(...moments(all, regulars, season, sky).map((m) => { const b = row(m.title, timeLabel(m.all)); b.addEventListener('click', () => { book.close(); if (!m.who && whom) { leave(); view.home() } go(m.all, { who: m.who }) }); return b })) }
  $('#weather').append(...[['any', 'As it comes'], ['clear', 'Clear'], ['falling', winter ? 'Snow' : 'Rain'], ['mist', 'Fog'], ...(season === 'summer' ? [['storm', 'Thunderstorm']] : [])].map(([v, t]) => new Option(t, v)))
  document.querySelectorAll('.scenes button').forEach((b, i) => { const s = SCENES[i]; b.addEventListener('click', () => { book.close(); if (whom) leave(); view.home(); go(sceneAt(s, new Clock().all), { air: s.sky, who: s.who }) }) })
  $('#visit').addEventListener('change', () => { const v = $('#visit'), d = v.validity.valid ? fromKey(v.value) : null; if (d === null) return; book.close(); go(d + hourOf(clock.all)) }); $('#weather').addEventListener('change', () => { book.close(); const air = $('#weather').value; if (air !== sky) go(clock.all, { air }) })
  const read = () => { if (book.open) return; ears.panel(false); fill(); book.showModal(); book.scrollTop = 0; setTimeout(headline, 60) }; for (const k of ['#book', '#cue']) $(k).addEventListener('click', read); $('#close').addEventListener('click', () => book.close()); book.addEventListener('click', (e) => { if (e.target === book) book.close() }); book.addEventListener('close', () => reveal())

  // --- buttons and keys
  const fit = () => { view.whole = !view.whole; $('#fit').setAttribute('aria-pressed', view.whole); $('#fit').title = view.whole ? 'Fill the window (F)' : 'Show whole painting (F)'; size() }, home = () => { leave(); view.home(); lens() }, zoom = (k) => { view.zoom(k); lens() }
  $('#live').addEventListener('click', live); $('#tour').addEventListener('click', watch); $('#pause').addEventListener('click', pause); $('#fit').addEventListener('click', fit); $('#closer').addEventListener('click', () => zoom(.72)); $('#wider').addEventListener('click', () => zoom(1 / .72)); $('#center').addEventListener('click', home)
  if (!document.fullscreenEnabled) $('#full').hidden = true; $('#full').addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}))
  const KEYS = { ' ': pause, l: live, d: () => go(dayOf(clock.all) + 12.6), n: () => go(dayOf(clock.all) + 20.6), f: fit, m: () => ears.turn(!ears.on), 0: home, p: () => pick(), '+': () => zoom(.75), '=': () => zoom(.75), '-': () => zoom(1.33), ArrowLeft: () => { leave(); view.move(-.12, 0) }, ArrowRight: () => { leave(); view.move(.12, 0) }, ArrowUp: () => { leave(); view.move(0, .12) }, ArrowDown: () => { leave(); view.move(0, -.12) } }
  addEventListener('keydown', (e) => { reveal(); if (reading() || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'Escape') { home(); return } const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k || e.target.closest?.('input,select') || e.key === ' ' && e.target.closest?.('button') || e.repeat && !/^Arrow|[-+=]/.test(e.key)) return; e.preventDefault(); k() })

  // --- fingers and the mouse on the picture
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.at(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? .012 : .0028)), e.clientX, e.clientY); lens() }, { passive: false })
  const fingers = new Map(); let gap = 0, start = null; canvas.addEventListener('pointerdown', (e) => { if (e.button) return; canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, e); start = e; gap = 0 }); const up = (e) => { fingers.delete(e.pointerId); gap = 0 }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('pointermove', (e) => { const o = fingers.get(e.pointerId); if (!o) return; const n = fingers.size; view.drag((e.clientX - o.clientX) / n, (e.clientY - o.clientY) / n); if (whom && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 6) leave(); fingers.set(e.pointerId, e); if (n === 2) { const [a, b] = [...fingers.values()], g = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (gap) view.at(gap / g, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); gap = g } lens() })
  // a click on somebody we know leans in on them; a click beside them steps back
  const under = (e) => { const f = view.seen, x = f.x + (e.clientX - view.box.x) / view.box.w * f.w, y = f.y + (1 - (e.clientY - view.box.y) / view.box.h) * f.h; let best = null, near = 1; for (const [k, p] of Object.entries(regulars.places)) { const z = p[3] ?? 0, [px, py] = stage.whereabouts([p[0], p[1], z + (k === 'coal' ? 1.4 : .95)]), [, top] = stage.whereabouts([p[0], p[1], z + 1.9]), tall = Math.max(.018 * f.h, (top - py) * (k === 'coal' ? 2.4 : 1.15)), d = Math.hypot((x - px) / (k === 'coal' ? 2 : .75), y - py) / tall; if (d < near) { near = d; best = k } } return best }
  let moved = 0; canvas.addEventListener('pointerdown', () => { moved = 0 }); canvas.addEventListener('pointermove', (e) => { if (fingers.has(e.pointerId)) moved += Math.hypot(e.movementX, e.movementY); else if (e.pointerType === 'mouse') { const k = under(e); canvas.classList.toggle('someone', !!k); canvas.title = k && k !== whom ? regulars.tell(k, clock.all).name : '' } })
  canvas.addEventListener('click', (e) => { if (moved > 6) return; const k = under(e); if (k && k !== whom && PEOPLE.includes(k)) meet(k); else if (k && /^(eddie|billy)$/.test(k)) pick() })
  canvas.addEventListener('dblclick', (e) => { view.at(view.goal.h > .2 ? .4 : 20, e.clientX, e.clientY); lens() })

  // --- the controls leave when nobody needs them, and come back with the first move
  let idle = 0; const reveal = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => { if (reading() || ears.open || document.querySelector('button:active,input:active') || document.activeElement?.matches('header :focus-visible,footer :focus-visible')) return reveal(); document.body.classList.add('idle') }, 3400) }
  for (const k of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'focusin']) addEventListener(k, reveal, { passive: true }); document.addEventListener('fullscreenchange', reveal)
  // a phone may take the graphics chip away from a page in the background: start afresh once somebody looks again. When it happens in plain sight the painting was too much for it, so the next try is a lighter one, and after a few there is no next
  const LOST = 'punxsutawney-lost', losses = () => { try { return +(sessionStorage.getItem(LOST) ?? 0) } catch { return 0 } }, lost = (n) => { try { n ? sessionStorage.setItem(LOST, n) : sessionStorage.removeItem(LOST) } catch {} }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.body.classList.add('away'); const again = () => { if (document.hidden) return document.addEventListener('visibilitychange', again, { once: true }); location.reload() }; if (document.hidden) return again(); const n = losses() + 1; lost(n); if (n < 4) return setTimeout(again, 1500 * n)
    const say = $('#say'); say.firstChild.textContent = 'The graphics on this computer keep giving up on the painting.'; const films = $('a[href="films/"]')?.cloneNode(true); if (films) say.append(films); say.append(el('button', 'Try again', { onclick: () => { lost(0); location.reload() } })); window.failed = 'graphics lost'; document.body.classList.add('failed') })

  // --- every picture. pace.js says how fine it may be
  const fixed = q.has('fine') || q.has('step'), rungs = () => ladder(view.box.w, view.box.h, devicePixelRatio), pace = new Pace(rungs(), Math.max(matchMedia('(pointer:coarse)').matches ? 1 : 0, 2 * losses())); if (fixed) pace.at = Math.min(pace.rungs.length - 1, +(q.get('step') ?? 0)); let last = 0, n = 0, spent = 0, busy = false, anew = false
  const size = () => { const b = view.place(); Object.assign(canvas.style, { width: b.w + 'px', height: b.h + 'px', left: b.x + 'px', top: b.y + 'px' }); if (pace.rungs[0].box !== b.w + ' ' + b.h) { pace.moved(rungs()); pace.rungs[0].box = b.w + ' ' + b.h } resize(b.w, b.h, pace.rungs[pace.at]); lens() }
  addEventListener('resize', size); size(); if (PEOPLE.includes(q.get('who'))) meet(q.get('who')); else if (q.has('look')) aim(q.get('look').split(',').map(Number)); view.jump(); if (q.has('paper')) pick(+q.get('paper') || undefined); if (q.has('sound')) ears.turn(true); told(); reveal()
  window.pace = () => ({ frames: n, ms: spent / n, step: pace.at, of: pace.rungs.length, took: [...pace.last], size: [canvas.width, canvas.height] }); window.tuned = { clock, view, ears, get sky() { return sky }, get whom() { return whom }, get paper() { return paper }, live, go, pick }
  // how long the graphics card needed for the picture begun at that time; nothing if the page was out of sight meanwhile
  const gfx = canvas.getContext('webgl2'), done = (began) => new Promise((ok) => { const mark = gfx.fenceSync(gfx.SYNC_GPU_COMMANDS_COMPLETE, 0); let away = document.hidden; gfx.flush(); const look = () => { away ||= document.hidden; if (mark && !gfx.isContextLost() && gfx.getSyncParameter(mark, gfx.SYNC_STATUS) !== gfx.SIGNALED) return setTimeout(look, 3); gfx.deleteSync(mark); ok(away ? null : performance.now() - began) }; setTimeout(look) })
  const seen = () => new Promise((ok) => { if (!document.hidden) return ok(); document.addEventListener('visibilitychange', function look() { if (!document.hidden) { document.removeEventListener('visibilitychange', look); ok() } }) })
  // a computer that can only show a new picture now and then says so
  const slides = () => { const weak = pace.rungs[pace.at].fps === SLIDES; if (weak === !$('#weak').hidden) return; $('#weak').hidden = !weak; const films = $('a[href="films/"]'); if (weak && films && !$('#weak a')) $('#weak').append(' ', films.cloneNode(true)) }
  // the next picture is never begun before the graphics card is done with the last one, so that everything else on the computer gets its turn
  const picture = (ms, gone) => { if (anew) { anew = false; size(); slides() } last = ms; n++; spent += Math.min(gone, 500)
    clock.step(); if (clock.mode === 'live' && seasonOn(clock.all) !== season && !document.body.classList.contains('away')) reopen({}); company(ms); const f = view.step(gone, whom ? 520 : 160), cars = draw(clock.t, f, clock.all, clock.rate); ears.tick(ms, () => ({ all: clock.all, t: clock.t, town: regulars.out(), view: { cx: f.x + f.w / 2, cy: f.y + f.h / 2, h: f.h, w: f.w }, cars: clock.running ? cars : [], moving: clock.running, people: cast.audience, D: stage.D, place: (p) => stage.whereabouts(p), quick: clock.rate > 20 })); show(); if (!window.ready) { window.ready = true; document.body.classList.add('ready') } }
  const loop = (ms) => { requestAnimationFrame(loop); if (document.hidden || busy) return; const gone = ms - last; if (gone < 1000 / +(q.get('fps') ?? (view.settled ? pace.rungs[pace.at].fps : 30)) - 3 || !anew && !clock.running && view.settled && --stale < 0 && gone < 240) return
    const began = performance.now(); busy = true; try { picture(ms, gone) } finally { done(began).then((took) => { busy = false; if (took !== null && !fixed && !building && !(stage.line.length && took < 100) && pace.took(took)) anew = true }) } }
  // before the curtain opens: get everything ready, then try a few pictures, light ones first, to find out what this computer can do
  let building = false /* while the graphics card is still making ready what may come by later, a late picture says nothing about the computer */
  const opening = async () => { await prepare(clock.t, view.seen, clock.all); await seen(); resize(view.box.w, view.box.h, { ...pace.rungs.at(-1), k: 90 / view.box.h }); await stage.rehearse(() => { const began = performance.now(); draw(clock.t, view.seen, clock.all, clock.rate); return done(began) })
    for (let found = fixed; !found;) { await seen(); size(); const took = []; while (took.length < 3 && !(took.at(-1) > 400 && took.length > 1)) { const began = performance.now(); draw(clock.t, view.seen, clock.all, clock.rate); took.push(await done(began)) } if (!took.includes(null)) found = pace.tried(Math.min(...took)) }
    anew = true; requestAnimationFrame(loop); setTimeout(() => { building = true; rest().finally(() => { building = false }) }, 1500); setTimeout(() => lost(0), 180000) }
  opening().catch((e) => { window.failed ??= String(e.stack ?? e); document.body.classList.add('failed'); throw e })
}
