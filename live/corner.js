// What the people and vehicles in this frame contribute to the sound.
// x/y in town metres. place projects onto the same plate the viewer sees.
import { weekday, hogday, easter } from './hours.js'
import { leafing } from './season.js'
import { clamp } from './kit.js'
const width = 16 / 9
const center = { cx: width / 2, cy: 0.5, h: 1, w: width }
const hourOf = (all) => ((all % 24) + 24) % 24
export class Corner {
  past = new Map()
  constructor(season) {
    this.season = season
  }
  sample(o, follow = true) {
    const { all, t, place, D, cars, people = [], moving = true, quick = false } = o
    const view = follow ? o.view ?? center : center
    const zoom = clamp(-Math.log10(Math.max(0.1, view.h))),
      turn = clamp((view.cx - width / 2) * 1.42, -1, 1)
    const hour = hourOf(all),
      night = hour < 5.4 || hour >= 22.75
    const winter = this.season === 'winter',
      spring = this.season === 'spring',
      summer = this.season === 'summer'
    const snow = D.snow || 0,
      rain = D.rain || 0,
      wind = Math.sin(0.079 * t + Math.sin(t * 0.041))
    const holiday = hogday(all),
      sunday = weekday(all) === 0,
      parade = easter(all)
    const shifted =
      this.last !== undefined &&
      (t < this.last ||
        t - this.last > 2.5 ||
        this.quick !== quick ||
        (!quick && Math.abs(all - this.hour - (t - this.last) / 3600) > 0.001))
    const fresh = shifted || !moving || !this.moving
    this.last = t
    this.hour = all
    this.moving = moving
    this.quick = quick
    const before = fresh ? new Map() : this.past,
      now = new Map()
    const events = [],
      motors = [],
      engines = [],
      bells = []
    function projected(p) {
      const [x, y] = place([p.x, p.y, 1])
      const dx = x - view.cx,
        dy = y - view.cy
      const d = Math.hypot(dx, dy)
      // Enter the sound over the outer eighth of the frame. Use the
      // painter's opacity too, especially in the last step through a door.
      const edge = 0.5 - Math.max(Math.abs(dx) / view.w, Math.abs(dy) / view.h)
      return {
        pan: clamp((x - width / 2) * 0.93, -0.82, 0.82),
        gain: 0.38 + 0.62 / (1 + (d / (view.h * 0.62 + 0.17)) ** 2),
        visible: clamp(edge * 8) * clamp(p.k ?? 1),
        dx,
        d,
      }
    }
    for (const c of cars) {
      if (!moving || c.z > 0.01 || c.y < -120 || c.id == null) continue
      const { pan, gain: distance, visible, dx, d: range } = projected(c)
      if (!visible) continue
      const gain = distance * visible
      const id = 'motor/' + c.id,
        old = before.get(id)
      const open = Math.max(...(c.door ?? [0, 0])),
        on = c.on ?? 1
      now.set(id, { open, on })
      if (old && !quick) {
        if (old.open > 0.14 && open <= 0.14)
          events.push({ id: id + '/door/' + Math.floor(t), key: 'door', x: pan, volume: 0.53 * gain, gap: 1 })
        if (old.on < 0.32 && on >= 0.32 && c.v < 0.5 && c.kind !== 'truck')
          events.push({
            id: id + '/start',
            key: 'start',
            x: pan,
            to: pan + Math.cos(c.d) * 0.35,
            volume: 0.38 * gain,
            rate: 0.9,
            gap: 7,
          })
      }
      if (c.parked || c.v <= 0.35 || on < 0.15) continue
      // A car easing away from the curb has a motor but no full pass.
      // Use the very same frame for the fallback engine and tire sounds.
      const presence = visible * clamp(on) * clamp(c.v / 6)
      if (!quick) {
        const d = Math.hypot(range, 0.62 * view.h + 0.05)
        engines.push({
          c,
          pan: clamp((dx / Math.max(0.3, view.w)) * 1.3, -0.85, 0.85),
          g: (0.16 + 0.84 / (1 + (d / 0.24) ** 2)) * presence * (winter ? 0.6 : 1),
        })
      }
      if (c.v < 2.5) continue
      // Listen along Mahoning just west of the signal, and along Findley
      // at the crossing. Braking, waiting and backing in are quieter.
      const ux = Math.cos(c.d),
        uy = Math.sin(c.d)
      const eta = ((-5 - c.x) * ux + (1 - c.y) * uy) / c.v
      const across = place([c.x + ux * 6, c.y + uy * 6, 1])[0] - place([c.x, c.y, 1])[0]
      const sweep = clamp(across * 2.4, -0.48, 0.48)
      const d = Math.hypot(c.x + ux * c.v * eta + 5, c.y + uy * c.v * eta - 1)
      if (d > 17) continue
      motors.push({
        id,
        eta,
        x: pan,
        to: clamp(pan + sweep, -0.8, 0.8),
        heavy: c.kind === 'truck',
        near: d < 9,
        presence: presence * distance,
        gain: gain * clamp(c.v / 5, 0.52, 1.05),
      })
    }
    let walkers = 0,
      feet = 0,
      side = 0,
      nearest
    for (const p of people) {
      const { pan, gain: distance, visible } = projected(p)
      if (!visible) continue
      const gain = distance * visible
      // A chat counts even standing still. Waiting alone at the light
      // carries less sound. No one can count as two people in close-up.
      const talking = p.act?.do === 'talk' || (p.act?.do === 'meet' && t >= p.act.both)
      // Spectators turn from one another to watch the procession. Use the
      // same speech weight as their animation, without counting them twice.
      const voice = talking ? 1 : clamp(p.chatter ?? 0)
      const activity = 0.22 + 0.78 * Math.max(voice, clamp((p.v ?? 1) / 1.1))
      walkers += visible * activity
      const w = gain * activity * (1 + 0.25 * voice)
      feet += w
      side += pan * w
      const id = 'person/' + (p.who ?? p.id),
        old = before.get(id)
      now.set(id, { distance: p.away })
      if (old && p.away < 2.1 && p.away <= 1.32 !== old.distance <= 1.32 && p.v > 0.1 && !quick)
        bells.push({ id, x: pan, gain })
      if (p.v > 0.65 && p.away > 2 && gain > (zoom > 0.3 ? 0.53 : 0.78) && (!nearest || nearest.gain < gain))
        nearest = { id, x: pan, gain, dx: Math.cos(p.d ?? 0) }
    }
    this.past = now
    if (nearest && moving && !quick)
      events.push({
        id: nearest.id + '/steps/' + Math.floor(t / 24),
        key: winter ? 'crunch' : 'heel',
        x: nearest.x,
        to: nearest.x + 0.1 * nearest.dx,
        volume: nearest.gain * (0.14 + 0.155 * zoom),
        group: 'walk',
        gap: 9,
      })
    const date = new Date(all * 36e5)
    const christmas =
      (date.getUTCMonth() === 11 && date.getUTCDate() >= 1) ||
      (date.getUTCMonth() === 0 && date.getUTCDate() < 7)
    const mood =
      holiday > 0.35 && hour < 12
        ? 'club'
        : rain > 0.27
        ? 'wet'
        : snow > 0.17
        ? 'snow'
        : night
        ? 'night'
        : christmas && hour > 16
        ? 'lights'
        : parade > 0.35 || (sunday && hour < 13)
        ? 'sunday'
        : hour < 10
        ? 'morning'
        : hour >= 18
        ? 'dusk'
        : 'day'
    return {
      shifted,
      view,
      bells,
      engines,
      scene: {
        seconds: t,
        hour,
        mood,
        day: 1 - clamp(D.lamps ?? 0),
        night,
        sunrise: 6.5,
        activity: { walkers, diners: 0 },
        profile: 'town',
        feet,
        crowdPan: feet > 0.1 ? side / feet : 0,
        autumn: +(this.season === 'autumn'),
        winter: +winter,
        summer,
        spring: spring ? leafing(all) : 0,
        rain,
        wet: D.wet ?? rain,
        snow,
        storm: snow * clamp((snow - 0.58) * 1.8),
        wind,
        gust: 0.5 + 0.32 * wind + 0.17 * Math.sin(t * 0.34),
        zoom,
        turn,
        cars: motors,
        events,
        moving,
      },
    }
  }
}
