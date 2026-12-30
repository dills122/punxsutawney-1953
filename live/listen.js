// Local to this painting. The speaker is always off on a fresh visit.
// The clock can explicitly carry a listening session across seasonal plates.
const $ = (id) => document.getElementById(id)
const key = 'punxsutawney-volumes'
export function listen(season) {
  const speaker = $('speaker'),
    mix = $('mix'),
    next = $('next')
  let sound,
    asked = false,
    lost = false,
    loading,
    name = null,
    timer,
    last = 0,
    ctx
  let saved = {}
  try {
    const data = JSON.parse(localStorage.getItem(key))
    if (data && typeof data === 'object' && !Array.isArray(data)) saved = data
  } catch {}
  // Earlier versions wrote every slider even when only Follow zoom changed.
  if (!saved.version) {
    if (saved.street === 0.34) delete saved.street
    if (saved.town === 0.36) delete saved.town
  }
  const kept = { follow: saved.follow !== false }
  function show() {
    const label = asked ? 'Mute sound' : 'Turn on sound'
    speaker.setAttribute('aria-label', label)
    speaker.setAttribute('aria-pressed', String(asked))
    speaker.title = label + ' (M)'
    next.disabled = !asked || !sound?.mix
    $('song').textContent = lost
      ? 'Sound unavailable'
      : !asked
      ? 'Sound off'
      : ctx?.state === 'suspended'
      ? 'Tap to resume'
      : name === null
      ? 'Tuning in…'
      : name || 'Just the street'
    if (!asked) $('soundNow').textContent = ''
  }
  function apply(save = false) {
    $('focusSound').textContent = kept.follow ? 'Follow zoom' : 'Fixed window'
    $('focusSound').setAttribute('aria-pressed', String(kept.follow))
    if (sound) {
      sound.follow = kept.follow
      for (const k of ['music', 'town', 'street']) sound.loud(k, kept[k])
      sound.mix?.trims(kept.carsLevel, kept.voicesLevel, kept.weatherLevel)
    }
    if (save)
      try {
        localStorage.setItem(key, JSON.stringify({ ...saved, version: 2, follow: kept.follow }))
      } catch {}
  }
  for (const k of ['music', 'street', 'town', 'carsLevel', 'voicesLevel', 'weatherLevel']) {
    const s = $(k)
    if (Number.isFinite(saved[k]) && saved[k] >= 0 && saved[k] <= Number(s.max) / 100)
      s.value = saved[k] * 100
    function update() {
      kept[k] = s.valueAsNumber / 100
      const text = s.value + '%'
      s.style.setProperty('--level', (s.valueAsNumber / Number(s.max)) * 100 + '%')
      s.setAttribute('aria-valuetext', text)
      $(k + 'Pct').value = text
    }
    update()
    s.oninput = () => {
      update()
      saved[k] = kept[k]
      apply(true)
    }
  }
  $('focusSound').onclick = () => {
    kept.follow = !kept.follow
    apply(true)
  }
  async function begin() {
    ctx = new AudioContext({ latencyHint: 'playback' })
    ctx.onstatechange = show
    if (navigator.audioSession) navigator.audioSession.type = 'playback'
    ctx.resume().catch(() => {})
    const [{ Sound, KINDS }, { loadCorner }] = await Promise.all([import('./sound.js'), import('./music.js')])
    sound = new Sound(ctx, season, Math.floor(Math.random() * 1e6))
    apply()
    for (let i = 0; i < 2; i++) {
      const maker = new Worker(new URL('./noises.js', import.meta.url), { type: 'module' })
      const kinds = KINDS.filter((_, n) => n % 2 === i)
      let left = kinds.length
      const target = sound
      maker.onmessage = (e) => {
        target.add(e.data)
        if (!--left) maker.terminate()
      }
      maker.postMessage({ kinds, hz: ctx.sampleRate })
    }
    await loadCorner(sound, (n) => {
      name = n
      show()
    })
    apply()
  }
  function quiet() {
    clearTimeout(timer)
    sound?.play(false)
    timer = setTimeout(() => {
      if (ctx && (!asked || document.hidden)) ctx.suspend().catch(() => {})
    }, 1100)
  }
  async function sync() {
    show()
    if (!asked || document.hidden) {
      quiet()
      return
    }
    clearTimeout(timer)
    if (ctx?.state === 'suspended') ctx.resume().catch(() => {})
    try {
      await (loading ??= begin())
    } catch (e) {
      console.warn('Sound unavailable', e)
      ctx?.close().catch(() => {})
      ctx = sound = loading = null
      asked = false
      lost = true
      overlay.panel(true)
      show()
      return
    }
    if (!asked || document.hidden) {
      quiet()
      return
    }
    sound.play(true)
    show()
  }
  function turn(on) {
    asked = on
    lost = false
    sync()
  }
  speaker.onclick = () => turn(!asked)
  next.onclick = () => sound?.mix?.next()
  document.addEventListener('visibilitychange', sync)
  addEventListener('pagehide', quiet)
  addEventListener('pageshow', (e) => {
    if (e.persisted) sync()
  })
  addEventListener(
    'pointerdown',
    (e) => {
      if (asked && ctx?.state === 'suspended') ctx.resume().catch(() => {})
    },
    { passive: true }
  )
  apply()
  show()
  return {
    turn,
    panel: overlay.panel,
    fade: quiet,
    get on() {
      return asked
    },
    get open() {
      return !mix.hidden
    },
    get playing() {
      const status = sound?.mix?.status()
      return { state: ctx?.state ?? 'none', name, which: status?.track, recorded: sound?.recorded, heard:sound?.heard, status }
    },
    tick(ms, scene) {
      if (!sound?.on || ms - last < 115) return
      last = ms
      const o = scene()
      sound.tick(o)
      if (mix.hidden) return
      const status = sound.mix?.status()
      const label = !o.moving
        ? 'Paused'
        : o.D.snow > 0.1
        ? 'Snowfall'
        : o.D.rain > 0.1
        ? 'Rain'
        : status?.pending === 'club'
        ? 'Groundhog Day'
        : status?.pending === 'sunday'
        ? 'Sunday'
        : status?.pending === 'night'
        ? 'After hours'
        : status?.pending === 'lights'
        ? 'Christmas lights'
        : o.town.truck && !o.town.truck.V.supper
        ? 'Coal delivery'
        : status?.pending === 'dusk'
        ? 'Evening'
        : 'Daytime'
      if ($('soundNow').textContent !== label) $('soundNow').textContent = label
    },
  }
}
