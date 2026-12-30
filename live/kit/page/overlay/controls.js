// A single overlay for full-window paintings. Classic script for offline books too.
(() => {
  const shell = `
    <header class="lp-bar">
      <div class="brand"><h1></h1><span></span></div>
      <nav aria-label="Painting controls">
        <button class="lp-live" id="live" aria-pressed="true" title="Return to local time">Live</button>
        <button id="tour" aria-label="Watch a day" aria-pressed="false" title="Watch a day in 90 seconds"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 17h20M5 21h14M6 14a6 6 0 0 1 12 0M12 2v3M4 6l2 2m14-2-2 2"/></svg><span>Watch a day</span></button>
        <button id="book" aria-label="Daybook" aria-haspopup="dialog" title="Daybook"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg><span id="bookLabel">Daybook</span></button>
        <div class="tools">
          <div class="icon pick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.6 0 2-1 1.6-2.2-.5-1.5.3-2.8 2-2.8H18a3 3 0 0 0 3-3.2C20.7 7 17 3 12 3"/><path d="M7.5 12v.01M9.5 7.8v.01M14.5 7.5v.01" stroke-width="2.6"/></svg></div>
          <button class="icon" id="fit" aria-pressed="false" title="Show whole painting (F)" aria-label="Show whole painting"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="m5 15 4-4 3 3 3-4 4 5"/></svg></button>
          <button class="icon" id="full" aria-label="Toggle fullscreen" title="Toggle fullscreen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button>
        </div>
      </nav>
    </header>
    <footer class="lp-bar">
      <div class="stamp">
        <output id="stamp" aria-live="off"></output>
        <div><div id="place"></div><div id="date"></div></div>
      </div>
      <div class="timeline">
        <button class="lp-pause" id="pause" aria-label="Pause" title="Pause or play"><svg viewBox="0 0 20 20" aria-hidden="true"><path id="toggle" d="M4 3h4v14H4zm8 0h4v14h-4z"/></svg></button>
        <div class="track">
          <input type="range" id="time" aria-label="Time of day" min="0" max="1439" step="1" value="720">
        </div>
      </div>
      <button class="lp-cue" id="cue" aria-haspopup="dialog" title="Explore the daybook"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg><span id="phase"></span></button>
      <div class="lp-audio" id="audio">
        <div class="capsule">
          <button id="speaker" aria-label="Enable sound" aria-pressed="false" title="Enable sound (M)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path class="lp-on" d="M16 8q4 4 0 8m2-11q7 7 0 14"/><path class="lp-off" d="m16 10 5 5m0-5-5 5"/></svg></button>
          <button class="lp-adjust" id="adjust" title="Sound settings" aria-label="Sound settings" aria-controls="mix" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg></button>
        </div>
        <section class="lp-mix" id="mix" aria-label="Sound settings" hidden>
          <div class="row"><span id="song" role="status">Sound off</span><button id="next" title="Next piece" aria-label="Next piece" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 10 6-10 6zM18 6v12"/></svg></button></div>
          <details class="fine">
            <summary>Balance the street</summary>
            <button id="trimReset">Reset balance</button>
          </details>
          <div class="sound-window">
            <button id="focusSound" title="Toggle camera focus for the sound" aria-pressed="true">Follow zoom</button>
            <span id="soundScene">Sound off</span>
          </div>
          <select aria-label="Listen at" id="hearAt"><option value="" disabled selected>Listen at…</option></select>
        </section>
      </div>
      <div class="capsule" role="group" aria-label="Window view">
        <button id="wider" title="Zoom out (−)" aria-label="Zoom out"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>
        <span id="magnification">100%</span>
        <button id="closer" title="Zoom in (+)" aria-label="Zoom in"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></button>
        <button class="lp-center" id="center" title="Reset view (0)" aria-label="Reset view"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4"/><circle cx="12" cy="12" r="3.2"/></svg></button>
      </div>
    </footer>`

  const ambience = new Set(['street', 'city', 'town', 'streetLevel', 'cityLevel', 'townLevel'])
  function level(id, caption, trim, initial = ambience.has(id) ? 20 : 30) {
    const label = document.createElement('label')
    const input = document.createElement('input')
    const value = document.createElement('output')
    input.type = 'range'
    input.id = id
    input.min = 0
    input.max = trim ? 150 : 100
    input.defaultValue = trim ? 100 : initial
    input.setAttribute('aria-label', caption + (trim ? ' relative volume' : ' volume'))
    value.id = id + 'Pct'
    value.textContent = input.value + '%'
    label.append(caption, input, value)
    return label
  }

  function mount({
    root = document.querySelector('main'), title, subtitle, place, ids = {},
    channels = { music: 'Music', street: 'Street' },
    balance = { trafficTrim: 'Cars', peopleTrim: 'Voices', weatherTrim: 'Weather' },
    levels = {}, moments = {}, seconds = false, phase = true, liveTitle, resetTitle
  }) {
    if (!root || document.querySelector('.lp-bar')) throw Error('Mount once inside the painting')
    const t = document.createElement('template')
    t.innerHTML = shell
    const ui = t.content
    const find = selector => ui.querySelector(selector)
    const slot = name => document.getElementById(name)?.content.cloneNode(true)
    const brand = find('.brand')
    const mark = slot('paintingMark')
    if (mark) brand.prepend(mark)
    find('h1').textContent = title
    if (subtitle) find('.brand span').textContent = subtitle
    else find('.brand span').remove()
    find('#place').textContent = place
    find('#time').setAttribute('aria-label', 'Time in ' + place)
    if (liveTitle) find('#live').title = liveTitle
    if (resetTitle) find('#center').title = resetTitle
    if (seconds) {
      find('#time').max = 86399
      find('#time').value = 43200
    }
    const rate = slot('playbackRate')?.querySelector('select')
    if (rate || !phase) find('#cue').remove()
    const details = find('.fine'), reset = find('#trimReset')
    for (const [id, name] of Object.entries(channels)) details.before(level(id, name, false, levels[id]))
    for (const [id, name] of Object.entries(balance)) reset.before(level(id, name, true))
    for (const [key, name] of Object.entries(moments)) find('#hearAt').add(new Option(name, key))
    const audio = find('.lp-audio'), mix = find('.lp-mix'), menu = find('#adjust')
    const stamp = find('#stamp'), time = find('#time')
    const nodes = Object.create(null)
    for (const el of ui.querySelectorAll('[id]')) nodes[el.id] = el
    // Let existing clock, camera and audio handlers keep their local names.
    for (const [key, alias] of Object.entries(ids)) {
      if (!nodes[key]) throw Error('Unknown overlay control ' + key)
      nodes[key].id = alias
    }
    const style = slot('paintingStyle')?.querySelector('select')
    if (style) {
      find('.pick').title = style.title || style.getAttribute('aria-label')
      find('.pick').append(style)
    } else find('.pick').remove()
    const tools = slot('paintingTools')
    if (tools) find('.tools').before(tools)
    const prev = slot('beforeTime'), after = slot('afterTime')
    if (prev) find('.track').before(prev)
    if (after) find('.track').after(after)
    if (rate) {
      rate.classList.add('lp-rate')
      audio.before(rate)
    }
    const names = new Set()
    for (const el of ui.querySelectorAll('[id]')) {
      if (names.has(el.id) || document.getElementById(el.id)) throw Error('Duplicate control ' + el.id)
      names.add(el.id)
    }
    stamp.htmlFor.add(time.id)
    for (const input of mix.querySelectorAll('input')) input.nextElementSibling.htmlFor.add(input.id)
    menu.setAttribute('aria-controls', mix.id)
    root.prepend(find('header'))
    root.append(ui)
    function update(input) {
      input.setAttribute('aria-valuetext', input.value + '%')
      input.style.setProperty('--level', 100 * input.valueAsNumber / Number(input.max) + '%')
      input.nextElementSibling.textContent = input.value + '%'
    }
    function panel(open) {
      mix.hidden = !open
      menu.setAttribute('aria-expanded', String(open))
      if (open) for (const input of mix.querySelectorAll('input')) update(input)
    }
    menu.onclick = () => panel(mix.hidden)
    mix.addEventListener('input', e => {
      if (e.target.matches('input[type=range]')) update(e.target)
    })
    reset.onclick = () => {
      for (const input of details.querySelectorAll('input')) {
        input.value = 100
        input.dispatchEvent(new Event('input', { bubbles: true }))
      }
    }
    for (const event of ['pointerdown', 'focusin']) {
      document.addEventListener(event, e => {
        if (!mix.hidden && !audio.contains(e.target)) panel(false)
      }, true)
    }
    window.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || mix.hidden) return
      e.stopImmediatePropagation()
      e.preventDefault()
      panel(false)
      menu.focus()
    }, true)
    return { panel, nodes }
  }
  globalThis.LivingControls = { mount }
})()
