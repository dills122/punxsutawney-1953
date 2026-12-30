// Two clocks. The painting decides what is present, Web Audio decides how
// quickly it can change. No playback rate is derived from simulation speed.
export const DEFAULT_STREET_VOLUME = 0.2

export async function decodeLayers(ctx, data, decode, windowTunes) {
  // Decode short layers first. One whole song at a time saves ~150 MB.
  const beds = Object.fromEntries(Object.entries(data).filter(([k]) => !(k in windowTunes)))
  const audio = await decode(ctx, beds)
  audio.load = async (key) => (await decode(ctx, { [key]: data[key] }))[key]
  return audio
}
// u and v are fractions of the uncropped painting. Leave them out when
// the painting already supplies just the people and trips in earshot.
export function soundFrame(s, { profile = 'city', follow = true } = {}) {
  const fraction = (x) => Math.max(0, Math.min(1, x))
  const rise = (x) => {
    const a = fraction(x)
    return a * a * (3 - 2 * a)
  }
  const count = (x) => (Number.isFinite(x) ? Math.max(0, x) : 0)
  const whole = { x: 0, y: 0, w: 1, h: 1 }

  profile = s.profile ?? profile
  follow = s.follow ?? follow
  const view = follow && s.view ? s.view : whole
  const { x = 0, y = 0, w = 1, h = 1 } = view
  const cx = x + w / 2,
    cy = y + h / 2
  const zoom = follow ? s.zoom ?? fraction(-Math.log10(Math.max(0.1, Math.min(w, h)))) : 0
  const turn = follow ? s.turn ?? Math.max(-1, Math.min(1, 2 * cx - 1)) : 0
  function project(p) {
    const u = p.u ?? cx,
      v = p.v ?? cy
    const edge = 0.5 - Math.max(Math.abs(u - cx) / w, Math.abs(v - cy) / h)
    const visible = p.visible === false || !(edge > 0) ? 0 : fraction(8 * edge) * fraction(p.opacity ?? 1)
    const d = Math.hypot((u - cx) * 1.78, v - cy)
    const gain = visible * (0.38 + 0.62 / (1 + (d / (0.62 * h + 0.17)) ** 2))
    return { visible, gain, pan: p.u == null ? p.x ?? 0 : u * 2 - 1 }
  }

  // Explicit counts belong to adapters with their own camera or crowd model.
  // Otherwise derive both the headcount and the sound energy from this frame.
  let walkers = 0,
    diners = 0,
    energy = 0,
    bearing = 0,
    tableBearing = 0,
    nearest
  const events = [...(s.events ?? [])]
  const hasPeople = Array.isArray(s.people)
  const hasDiners = Array.isArray(s.diners)
  const seen = new Set()
  const walking = new Set()
  function person(p, seated) {
    if (p.occupied === false || p.outside === false || (p.id != null && seen.has(p.id))) return
    const { visible, gain, pan } = project(p)
    if (!visible) return
    if (p.id != null) seen.add(p.id)
    if (seated) {
      diners += visible
      tableBearing += pan * visible
      return
    }
    const pace = p.stopped || p.moving === false ? 0 : fraction((p.speed ?? 1.1) / 1.1)
    const weight = p.talking ? 1 : 0.22 + 0.78 * pace
    walkers += visible * weight
    const loudness = gain * weight * (p.talking ? 1.25 : 1)
    energy += loudness
    bearing += loudness * pan
    if (p.id != null && pace > 0.58) {
      walking.add(p.id)
      if (gain > (zoom > 0.3 ? 0.53 : 0.78) && (!nearest || gain > nearest.gain)) nearest = { id: p.id, pan, gain }
    }
  }
  if (hasDiners) for (const p of s.diners) person(p, true)
  if (hasPeople) for (const p of s.people) person(p, p.seated)
  if (nearest && s.moving !== false && !(s.speed > 1) && !events.some((e) => e.key === 'heel' || e.key === 'crunch')) {
    events.push({
      id: 'steps/' + nearest.id + '/' + Math.floor((s.seconds ?? 0) / 24),
      walker: nearest.id,
      key: s.snow > 0.28 || s.winter > 0.5 ? 'crunch' : 'heel',
      x: nearest.pan,
      volume: nearest.gain * (0.14 + 0.155 * zoom),
      group: 'walk',
      gap: 9,
    })
  }
  const crowdPan = s.crowdPan ?? (energy ? bearing / energy : 0)
  const tablePan = s.tablePan ?? (diners ? tableBearing / diners : 0.29)
  walkers = count(s.activity?.walkers ?? (hasPeople ? walkers : s.feet))
  const seated = hasDiners || (hasPeople && s.tables == null)
  diners = count(s.activity?.diners ?? (seated ? diners : 2 * count(s.tables)))
  const feet = count(hasPeople ? energy : s.feet ?? walkers)
  const tables = count(hasDiners ? diners / 2 : s.tables ?? diners / 2)

  // Keep the actual trip ID for independent release. A painting may give
  // the precise time to closest approach, or a signed horizontal velocity.
  const cars = [],
    trips = new Set()
  let load = 0
  for (const c of s.moving === false ? [] : s.cars ?? []) {
    if (c.id == null || trips.has(c.id) || c.parked || c.stopped || c.moving === false || c.speed <= 0) continue
    const { gain, pan } = project(c)
    const pace = fraction((c.speed ?? 6) / 6)
    const presence = fraction(c.presence ?? 1) * gain * pace
    if (!(presence > 0)) continue
    const eta = c.eta ?? (c.du ? (cx - c.u) / c.du : NaN)
    if (!Number.isFinite(eta)) continue
    const to = c.to ?? Math.max(-1, Math.min(1, pan + 9.6 * (c.du ?? 0)))
    trips.add(c.id)
    load += presence
    cars.push({ ...c, eta, x: pan, to, presence, gain: (c.gain ?? 1) * gain * pace })
  }
  const activity = {
    walkers,
    diners,
    movingCars: cars.length,
    murmur: rise((walkers - 3) / 6),
    crowd: rise((walkers - 5) / 9),
    dining: rise((diners - 1) / 4),
    traffic: load > 0 ? 0.66 + 0.34 * rise((load - 1) / 3) : 0,
  }
  return {
    ...s,
    activity,
    feet: profile === 'town' ? 8 * (1 - Math.exp(-feet / 26)) : feet,
    tables,
    // Keep seat counts intact for the clock and score. A handful of
    // diners should not drown out the quieter street in the town mix.
    tableLevel: activity.dining * (profile === 'town' ? 0.2 : 1),
    crowdPan,
    tablePan,
    cars,
    events,
    walking,
    zoom,
    turn,
  }
}

// Procedural fallback layers can share the same response without Web Audio.
export function activityMix(s, options) {
  return soundFrame(s, options).activity
}

export function createSound(
  ctx,
  bank,
  announce = () => {},
  {
    profile = 'city',
    follow = true,
    distant = false,
    titles: windowTunes = {},
    playlists: musicSets = {},
    outputs = null,
    phaseSeed,
    passRate: recordedRate,
    passGain: recordedGain,
    passGap: recordedGap,
    carKeys = Object.keys(bank)
      .filter((k) => /^car[0-9]+$/.test(k))
      .sort(),
  } = {}
) {
  // Either own the final output, or feed an existing painting's mixer.
  // In the latter case the parent controls mute, limiting and suspension.

  const unit = (n) => Math.min(1, Math.max(n, 0)),
    limit = (n) => Math.min(0.94, Math.max(n, -0.94))
  function hash(s) {
    let n = 5381
    for (const c of String(s)) n = (Math.imul(33, n) ^ c.charCodeAt(0)) >>> 0
    n = Math.imul(n ^ (n >>> 16), 2246822519) >>> 0
    return n / 4294967296
  }
  function level(to, v = 0) {
    const g = ctx.createGain()
    g.gain.value = v
    g.connect(to)
    return g
  }
  const glides = new WeakMap()
  function glide(p, value, t, tau = 0.6) {
    if (!Number.isFinite(value)) return
    const last = glides.get(p)
    if (last === value || (value !== 0 && Math.abs(last - value) < 0.0004)) return
    p.setTargetAtTime(value, t, tau)
    glides.set(p, value)
  }
  function tone(to, type, hz, gain = 0) {
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = hz
    f.Q.value = -3
    f.gain.value = gain
    f.connect(to)
    return f
  }
  function master() {
    const guard = ctx.createDynamicsCompressor()
    guard.threshold.value = -9
    guard.knee.value = 7
    guard.ratio.value = 14
    guard.attack.value = 0.002
    guard.release.value = 0.2
    // Compressor makeup varies by browser. Leave headroom even with all the
    // faders up, and catch transient overshoot before reaching the speakers.
    const ceiling = ctx.createWaveShaper()
    const curve = Float32Array.from({ length: 8193 }, (_, i) => {
      const v = i / 4096 - 1,
        a = Math.abs(v)
      return Math.sign(v) * (a <= 0.53 ? a : 0.53 + 0.3 * Math.tanh((a - 0.53) / 0.3))
    })
    ceiling.curve = curve
    guard.connect(ceiling)
    ceiling.connect(ctx.destination)
    return level(guard)
  }
  const main = outputs ? null : master(),
    city = level(outputs?.street ?? main),
    music = level(outputs?.music ?? main),
    score = level(music, 1)
  const town = outputs?.town ? level(outputs.town, 1) : null
  const wall = tone(city, 'lowpass', 5700),
    motors = level(wall, 1),
    road = tone(motors, 'highshelf', 2850)
  const weather = level(city, 1),
    voices = level(town ?? wall, 1),
    sky = tone(weather, 'lowpass', 5500),
    talk = tone(voices, 'lowpass', 2900)
  const actors = new Set(),
    fired = new Map(),
    cool = new Map(),
    beds = {}
  function pan(to, x = 0) {
    const p = ctx.createStereoPanner()
    p.pan.value = x
    p.connect(to)
    return p
  }
  function joined(source) {
    if (source.duration < 2) return source
    // Rejoin inside the decoded buffer as well. This removes any residual
    // MP3 padding on browsers that keep a partial first or final frame.
    const n = Math.round(0.83 * source.sampleRate),
      len = source.length - n
    const out = ctx.createBuffer(source.numberOfChannels, len, source.sampleRate)
    for (let i = 0; i < source.numberOfChannels; i++) {
      const a = source.getChannelData(i),
        b = out.getChannelData(i)
      b.set(a.subarray(0, len))
      for (let j = 0; j < n; j++) {
        const w = (j / n) * Math.PI * 0.5
        b[j] = a[len + j] * Math.cos(w) + a[j] * Math.sin(w)
      }
    }
    return out
  }
  for (const [i, k] of ['plaza', 'hushed', 'tables', 'birds', 'wind', 'leaves', 'rain', 'sill'].entries()) {
    if (!bank[k]) continue
    const p = pan(['plaza', 'hushed', 'tables'].includes(k) ? talk : sky),
      g = level(p)
    const src = ctx.createBufferSource()
    src.buffer = joined(bank[k])
    src.loop = true
    src.connect(g)
    // A different arrival need not open on the very same laugh or gust.
    const phase = phaseSeed == null ? (0.22 + i * 0.391) % 1 : hash(phaseSeed + '/' + k)
    src.start(ctx.currentTime, src.buffer.duration * phase)
    beds[k] = { p, g }
  }
  let previous,
    priorTime = 0,
    lastCar = -1,
    scene = {},
    song,
    request,
    started = -100,
    rest = -1,
    sequence = 0
  let climate = '',
    pending = '',
    since = 0,
    selection = [],
    preferred = '',
    count = 0,
    passes = 0,
    lastEvent = '',
    lastPassTime = -100
  function change(key, t, manual = false) {
    if (!key || key === request || (!manual && key === song?.key)) return
    const token = ++sequence
    request = key
    started = t
    rest = -1
    function install(buffer) {
      if (token !== sequence) return
      const now = Math.max(t, ctx.currentTime),
        fade = manual ? 1.1 : 3.1
      let at = now + 0.04
      if (song) {
        // A short breath between harmonies. Never pile up different songs.
        const begin = Math.max(now, song.at)
        song.g.gain.setTargetAtTime(0, begin, fade / 5)
        song.src.stop(begin + fade + 0.08)
        at = begin + fade + 0.28
      }
      const src = ctx.createBufferSource(),
        g = level(score)
      src.buffer = buffer
      src.connect(g)
      src.start(at)
      g.gain.setTargetAtTime(1, at, manual ? 0.65 : 1.18)
      song = { key, src, g, at, end: at + buffer.duration }
      request = null
      started = at
      announce(windowTunes[key])
    }
    if (bank[key]) install(bank[key])
    else
      Promise.resolve()
        .then(() => bank.load(key))
        .then(install)
        .catch((err) => {
          if (token === sequence) {
            request = null
            rest = ctx.currentTime + 20
            console.warn('Track unavailable', err)
          }
        })
  }
  function next(t = ctx.currentTime) {
    const queue = Array.from(new Set([...selection, ...Object.keys(windowTunes)]))
    if (request || song?.at > t + 0.5) return
    change(queue[(queue.indexOf(song?.key) + 1) % queue.length], t, true)
  }
  function directScore(s, t) {
    const { rain, snow, hour: h, night, winter, tables } = s
    const mood =
      s.mood ??
      (snow > 0.35
        ? 'snow'
        : rain > 0.32
        ? 'wet'
        : night
        ? 'night'
        : h >= 17
        ? 'dusk'
        : h < 10
        ? 'morning'
        : tables > 0.2
        ? 'terrace'
        : winter > 0.75
        ? 'snow'
        : 'day')
    if (pending !== mood) {
      pending = mood
      since = t
    }
    if (!climate || (t - since > 5.5 && t - started > 15)) {
      const changed = climate !== mood
      climate = mood
      selection = musicSets[mood] ?? musicSets.day ?? Object.keys(windowTunes)
      preferred = selection[0]
      if (changed && !request && t >= rest) change(preferred, t)
    }
    if (song && t > song.end) {
      rest = t + (night ? 31 : 12) + 9 * hash(song.key)
      lastSong = song.key
      song = null
      announce('Street interlude')
    }
    if (selection.length && !song && !request && t >= rest)
      change(selection[(selection.indexOf(lastSong) + 1) % selection.length], t)
    glide(score.gain, (night ? 0.86 : 1) * (1 - 0.12 * s.storm - 0.06 * rain), t, 2.5)
  }
  let lastSong = ''
  function position(a, t, power = 1) {
    const { zoom: z, turn } = scene
    const u = unit((t - a.at) / a.duration)
    const x = a.x + (a.end - a.x) * u * u * (3 - 2 * u)
    const emphasis = Math.max(0.53, 1 + z * (0.42 - 1.02 * Math.abs(x - turn * 0.56)))
    glide(a.p.pan, limit(x * (1 + 0.1 * z) - turn * z * 0.32), t, 0.105)
    glide(a.g.gain, a.volume * emphasis * power, t, 0.22)
  }
  function sound(id, key, t, x, end, volume, rate = 1, offset = 0, delay = 0, source = {}) {
    const buffer = bank[key]
    if (!buffer || offset >= buffer.duration - 0.25) return
    const src = ctx.createBufferSource(),
      p = pan(key.startsWith('car') ? road : ['start', 'stop', 'door'].includes(key) ? motors : town ?? wall, x),
      g = level(p)
    const at = t + delay,
      env = level(g)
    src.buffer = buffer
    src.playbackRate.value = rate
    src.connect(env)
    env.gain.setTargetAtTime(1, at, offset > 0.28 ? 0.135 : 0.009)
    const a = {
      p,
      g,
      x,
      end,
      src,
      at: at - offset / rate,
      duration: buffer.duration / rate,
      volume,
      id,
      key,
      walker: source.walker,
    }
    actors.add(a)
    position(a, t, source.power)
    src.onended = () => {
      actors.delete(a)
      p.disconnect()
    }
    src.start(at, offset)
    lastEvent = key
    count++
    if (key.startsWith('car')) {
      lastPassTime = t
      passes++
    }
  }
  function once(id, group, t, gap, play) {
    if (fired.has(id)) return
    fired.set(id, t)
    if (t - (cool.get(group) ?? -100) < gap) return
    cool.set(group, t)
    play()
  }
  function cancel(t) {
    for (const a of actors) {
      a.g.gain.setTargetAtTime(0, t, 0.095)
      a.src.stop(t + 0.6)
    }
    actors.clear()
    cool.clear()
  }
  function update(s, t = ctx.currentTime) {
    if (!s) return
    s = soundFrame(
      {
        day: 1,
        night: false,
        hour: 12,
        sunrise: 6,
        seconds: t,
        wind: 0,
        gust: 0.5,
        rain: 0,
        snow: 0,
        storm: 0,
        autumn: 0,
        winter: 0,
        spring: 0,
        moving: true,
        ...s,
      },
      { profile, follow }
    )
    const dt = t - priorTime,
      speed = s.speed || 1
    const jump =
      previous &&
      (s.seconds < previous.seconds - 0.03 ||
        speed !== (previous.speed || 1) ||
        Math.abs(s.seconds - previous.seconds - dt * speed) > Math.max(2.2, 0.5 * speed))
    if (jump || (!s.moving && previous?.moving)) {
      cancel(t)
      if (jump) fired.clear()
    }
    const { activity } = s
    scene = s
    previous = s
    priorTime = t
    for (const [k, at] of fired) if (t - at > 160) fired.delete(k)
    const { zoom: z, turn, rain: r, snow, storm, gust, day, autumn, winter, hour: h, night } = s
    const blanket = unit(0.24 * winter + 0.76 * snow),
      wet = unit(r + snow),
      pavement = unit(s.wet ?? r)
    const wind = 0.6 + 0.72 * gust,
      air = 1 - 0.18 * z
    const social = unit(s.feet / (distant ? 15 : 18)) * (night ? 0.31 : 1) * (0.98 - 0.59 * wet - 0.25 * storm)
    const focus = (x) => 1 + z * (0.37 - 0.82 * Math.abs(x - 0.54 * turn))
    function layer(k, v, x, tau) {
      const b = beds[k]
      if (!b) return
      glide(b.g.gain, v, t, tau)
      glide(b.p.pan, limit(x), t, 0.66)
    }
    const x = s.crowdPan
    const { murmur, crowd, dining } = activity
    // A sparse new scene should not inherit the last scene's busy crowd.
    // Let the room tail decay naturally, including after a hard seek.
    const fade = (weight, normal) => (jump || weight < 0.2 ? 0.3 : normal)
    layer('plaza', social * crowd * (distant ? 0.76 : 0.34) * focus(x), x - 0.22 * turn * z, fade(crowd, 1.9))
    layer(
      'hushed',
      ((0.013 + 0.31 * social) * murmur + 0.085 * Math.min(3, s.tables) * s.tableLevel) * air,
      x * 0.3 + 0.16,
      fade(Math.max(murmur, dining), 2.8)
    )
    layer(
      'tables',
      unit(s.tables / 2.45) * s.tableLevel * 0.72 * focus(s.tablePan),
      s.tablePan - 0.22 * turn * z,
      fade(dining, 1.6)
    )
    const dawn = unit(1 - Math.abs(h - s.sunrise - 0.43) / 2.3)
    layer(
      'birds',
      day * (1 - 0.9 * winter) * (1 - 0.92 * wet) * (0.044 + 0.088 * dawn + 0.024 * s.spring) * (distant ? 1 : 0.61),
      -0.31 + 0.09 * gust,
      2.2
    )
    layer('wind', (0.024 + 0.048 * blanket + 0.29 * storm + 0.05 * r) * wind * air, 0.12 * s.wind, 1.25)
    layer(
      'leaves',
      (0.052 + 0.092 * autumn + 0.031 * s.spring) * (1 - 0.86 * winter) * wind * (1 - 0.6 * wet) * air,
      -0.2 + 0.06 * s.wind,
      1.28
    )
    layer('rain', r * (0.242 + 0.066 * gust), distant ? 0.12 : 0.23, 1.15)
    layer('sill', r * (distant ? 0.34 : 0.27) * wind, -0.18, 1.8)
    glide(wall.frequency, (distant ? 5570 : 6970) * (1 - 0.55 * blanket + 0.28 * z), t, 0.65)
    glide(talk.frequency, 2650 + 680 * z - 640 * blanket, t, 0.58)
    glide(road.gain, 3.9 * pavement - 3.4 * blanket, t, 0.85)
    glide(sky.frequency, 5400 - 1750 * blanket, t, 1.35)
    if (Object.keys(windowTunes).length) directScore(s, t)
    // Switching listening distance or profile keeps the same playing
    // sources. Only the next pass takes on the new pitch and spacing.
    const townMix = (s.profile ?? profile) === 'town'
    const passRate = recordedRate ?? (townMix ? 0.82 : 1)
    const passGain = recordedGain ?? (townMix ? 0.69 : 1)
    const passGap = recordedGap ?? (townMix ? 2.9 : distant ? 1.95 : 1.41)
    const fast = speed > 1
    for (const a of actors) {
      if (t > a.at + a.duration) {
        actors.delete(a)
        continue
      }
      const tracked = !fast && a.key.startsWith('car')
      const car = tracked && s.cars.find((m) => m.id === a.id)
      if ((tracked && !car) || (a.walker != null && !s.walking.has(a.walker))) {
        // A red light can stop one driver while the adjacent lane moves.
        a.g.gain.setTargetAtTime(0, t, 0.11)
        a.src.stop(t + 0.65)
        actors.delete(a)
        continue
      }
      position(a, t, car ? car.gain * activity.traffic : 1)
    }
    if (!s.moving) return
    // In a time-lapse, pick representative moving cars from the scene.
    // Keep their sound in real time and omit tiny, rapidly skipped gestures.
    if (carKeys.length)
      for (const m of s.cars) {
        if (
          (night && distant && hash(m.id + 'far') < 0.52) ||
          m.eta > (fast ? 4 : 2.35 / passRate) ||
          m.eta < (fast ? -1.8 : -0.22)
        )
          continue
        once('car:' + m.id, 'car', t, fast ? (night ? 14 : activity.movingCars >= 3 ? 4.15 : 7.6) : passGap, () => {
          let index = Math.floor(hash(m.id) * carKeys.length)
          if (index === lastCar) index = (index + Math.ceil(carKeys.length * 0.42)) % carKeys.length
          lastCar = index
          const rate = passRate * ((m.heavy ? 0.922 : 0.981) + 0.064 * hash(m.id + 'r'))
          const level =
            (distant ? 0.81 : 0.96) *
            (night ? 0.66 : 1) *
            (m.near ? 1 : 0.79) *
            (m.heavy ? 1.09 : 0.98) *
            (1 - 0.34 * blanket + 0.09 * pavement) *
            (0.89 + 0.19 * hash(m.id + 'a'))
          sound(
            m.id,
            carKeys[index],
            t,
            m.x,
            m.to,
            passGain * level * (fast ? m.gain * activity.traffic : 1),
            rate,
            fast ? 0 : Math.max(0, 2.4 - m.eta * rate),
            0,
            { power: fast ? 1 : m.gain * activity.traffic }
          )
        })
      }
    if (fast) return
    for (const e of s.events) {
      once(e.id, e.group || e.key, t, e.gap ?? 2, () => {
        const rate = e.rate || 0.968 + 0.067 * hash(e.id)
        sound(e.id, e.key, t, e.x, e.to ?? e.x, e.volume, rate, e.offset || 0, 0, { walker: e.walker })
        if (e.key === 'wing')
          for (let i = 1; i < 3; i++)
            sound(e.id + i, e.key, t, e.x, e.to ?? e.x, e.volume * (1 - 0.19 * i), rate - 0.07 * i, 0, 0.125 * i * i)
      })
    }
  }
  return {
    update,
    next,
    reset(t = ctx.currentTime) {
      cancel(t)
      fired.clear()
      previous = null
    },
    trims: (cars, people, sky, t = ctx.currentTime) => {
      glide(motors.gain, cars, t, 0.14)
      glide(voices.gain, people, t, 0.14)
      glide(weather.gain, sky, t, 0.14)
    },
    levels: (m = 0, s = DEFAULT_STREET_VOLUME, t = ctx.currentTime) => {
      glide(music.gain, 1.84 * m, t, 0.11)
      glide(city.gain, 1.95 * s, t, 0.11)
    },
    audible: (on, t = ctx.currentTime) => {
      if (main) glide(main.gain, on ? 1 : 0, t, on ? 0.33 : 0.039)
      if (!on) cancel(t)
    },
    status: () => ({
      climate,
      pending,
      track: song?.key,
      weather: [scene.rain, scene.snow, scene.storm],
      zoom: scene.zoom,
      turn: scene.turn,
      feet: scene.feet,
      tables: scene.tables,
      cars: scene.cars?.length,
      activity: scene.activity,
      profile: scene.profile ?? profile,
      moving: scene.moving,
      active: actors.size,
      count,
      passes,
      lastEvent,
      lastPassTime,
      clock: ctx.currentTime,
    }),
  }
}
