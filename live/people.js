// Shared helpers for people who keep time. Everything here is a pure function of the clock:
// ask for any instant and you get the same answer, whether the page has been open for a day or a second.
// Times are integer milliseconds. Distances are in your own units (metres are easiest).

function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}
function mix(h) {
  h = Math.imul(h ^ h >>> 16, 0x45d9f3b); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d)
  return (h ^ h >>> 16) >>> 0
}

// const random = dice('seed'); random('mira', 'lunch') is always the same number in [0, 1).
export function dice(seed) {
  const base = hash(String(seed))
  return (...keys) => {
    let h = base
    for (const key of keys) h = mix(h + 0x9e3779b9 ^ (typeof key === 'number' ? Math.imul(key | 0, 0x27d4eb2f) ^ Math.floor(key / 4294967296) : hash(key)))
    return mix(h) / 4294967296
  }
}

// A walkable line through [x, y] points. at(distance) gives the position on the line, and facing(distance) the
// direction someone faces there. They turn corners gradually, over `turn` units each side.
export function path(points, turn = 0.6) {
  const at = [0]
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  const length = at.at(-1)
  function spot(distance) {
    const d = Math.min(length, Math.max(0, distance))
    let i = 1
    while (i < at.length - 1 && at[i] < d) i++
    const [ax, ay] = points[i - 1], [bx, by] = points[i] ?? points[i - 1], u = (d - at[i - 1]) / (at[i] - at[i - 1] || 1)
    return { x: ax + (bx - ax) * u, y: ay + (by - ay) * u }
  }
  function facing(distance) {
    const a = spot(distance - turn), b = spot(distance + turn), n = Math.hypot(b.x - a.x, b.y - a.y)
    return n > 1e-6 ? { dx: (b.x - a.x) / n, dy: (b.y - a.y) / n } : { dx: 1, dy: 0 }
  }
  return { points, length, at: spot, facing }
}

// Named places joined by walkable links. route(a, b) is the shortest way, or throws if there is none.
//   streets({ door: [0, 0], well: [4, 3] }, [['door', 'well']])
export function streets(places, links) {
  const near = new Map(Object.keys(places).map(name => [name, []])), known = new Map()
  for (const [a, b] of links) {
    if (!places[a] || !places[b]) throw new Error(`Link to an unknown place: ${a} - ${b}`)
    const d = Math.hypot(places[a][0] - places[b][0], places[a][1] - places[b][1])
    near.get(a).push([b, d]); near.get(b).push([a, d])
  }
  return {
    places,
    route(from, to) {
      const key = from + '\n' + to
      if (known.has(key)) return known.get(key)
      const cost = new Map([[from, 0]]), back = new Map(), open = new Set([from])
      while (open.size) {
        let here
        for (const name of open) if (here === undefined || cost.get(name) < cost.get(here)) here = name
        open.delete(here)
        if (here === to) break
        for (const [next, d] of near.get(here) ?? []) {
          const c = cost.get(here) + d
          if (c < (cost.get(next) ?? Infinity)) { cost.set(next, c); back.set(next, here); open.add(next) }
        }
      }
      if (!cost.has(to)) throw new Error(`No way from ${from} to ${to}`)
      const names = [to]
      while (names[0] !== from) names.unshift(back.get(names[0]))
      const line = path(names.map(name => places[name]))
      known.set(key, line)
      return line
    }
  }
}

// Turns a regular's day into stays and walks.
//   stays: [{ place, until, doing }, ...] in order. They leave at `until` and the walk to the next place follows.
//   A stay is cut short, never skipped, when they arrive late. The last one may leave out `until`.
//   speed: units per second. start: when the first stay begins.
export function schedule(stays, { map, speed, start = 0 }) {
  const legs = []
  let t = start
  stays.forEach((stay, i) => {
    const until = Math.max(t, stay.until ?? Infinity)
    legs.push({ ...stay, kind: 'stay', from: t, to: until })
    const next = stays[i + 1]
    if (!next || until === Infinity) return
    const line = map.route(stay.place, next.place), pace = next.speed ?? speed
    t = until + Math.ceil(line.length / pace * 1000) + (line.length ? RAMP : 0)
    if (line.length) legs.push({ kind: 'walk', from: until, to: t, line, pace, carrying: next.carrying, toward: next.place })
  })
  return legs
}
const RAMP = 700 // Setting off and stopping each take this long, so nobody jerks into motion.

function covered(ms, total, pace) {
  const s = ms / 1000, ramp = RAMP / 1000, end = total / 1000
  if (s < ramp) return pace * s * s / (2 * ramp)
  if (s > end - ramp) return pace * (end - ramp) - pace * (end - s) ** 2 / (2 * ramp)
  return pace * (s - ramp / 2)
}

// Where someone is at time t, or null before their first stay or after their last.
// `walked` is the distance covered: drive the legs from it (not from time) and feet never slide. `toGo` is the distance
// still ahead. `since` and `left` are milliseconds into and until the end of this stay or walk.
export function whereIs(legs, t, map) {
  const leg = legs.find(l => t >= l.from && t < l.to)
  if (!leg) return null
  if (leg.kind === 'stay') {
    const [x, y] = map.places[leg.place]
    return { x, y, dx: 0, dy: 0, walking: false, walked: 0, doing: leg.doing, place: leg.place, since: t - leg.from, left: leg.to - t }
  }
  const total = leg.to - leg.from, walked = Math.min(leg.line.length, covered(t - leg.from, total, leg.pace) * leg.line.length / covered(total, total, leg.pace))
  return { ...leg.line.at(walked), ...leg.line.facing(walked), walking: true, walked, carrying: leg.carrying, toward: leg.toward, toGo: leg.line.length - walked, since: t - leg.from, left: leg.to - t }
}

// Passers-by. Nobody is stored: each one follows from the seed and the clock.
//   routes: [{ line: path(...), share(t) or number, speed, name }]
//   rate(t): people setting off per minute, all routes together. Shape it with rush hours, bells and rain.
//   Everyone enters at the start of a line and leaves at its end, so end lines at doors, corners or the frame's edge.
const SLOT = 5000
export function crowd({ seed, routes, rate, speed = [1.1, 1.6], width = 1 }) {
  const random = dice(seed), slots = new Map()
  const slowest = Math.min(speed[0], ...routes.map(r => r.speed?.[0] ?? Infinity))
  const longest = Math.max(...routes.map(r => r.line.length)) / slowest * 1000
  function fill(slot) {
    if (slots.has(slot)) return slots.get(slot)
    const t = slot * SLOT, wanted = Math.max(0, rate(t)) * SLOT / 60000, people = []
    const count = Math.floor(wanted) + (random(slot, 'extra') < wanted % 1 ? 1 : 0)
    const shares = routes.map(r => Math.max(0, typeof r.share === 'function' ? r.share(t) : r.share ?? 1))
    const all = shares.reduce((a, b) => a + b, 0)
    for (let i = 0; i < count && all > 0; i++) {
      let pick = random(slot, i, 'route') * all, n = 0
      while (n < shares.length - 1 && (pick -= shares[n]) >= 0) n++
      const [low, high] = routes[n].speed ?? speed
      people.push({
        id: slot + ':' + i, route: routes[n], from: t + Math.floor(random(slot, i, 'start') * SLOT),
        pace: low + (high - low) * random(slot, i, 'pace'), side: (random(slot, i, 'side') * 2 - 1) * width / 2,
        look: random(slot, i, 'look')
      })
    }
    slots.set(slot, people)
    if (slots.size > 4000) slots.delete(slots.keys().next().value)
    return people
  }
  return {
    at(t) {
      const out = []
      for (let slot = Math.floor((t - longest) / SLOT); slot <= Math.floor(t / SLOT); slot++) {
        for (const p of fill(slot)) {
          const walked = (t - p.from) / 1000 * p.pace
          if (walked < 0 || walked > p.route.line.length) continue
          const spot = p.route.line.at(walked), { dx, dy } = p.route.line.facing(walked)
          out.push({ id: p.id, look: p.look, route: p.route.name, x: spot.x - dy * p.side, y: spot.y + dx * p.side, dx, dy, walking: true, walked, pace: p.pace, toGo: p.route.line.length - walked })
        }
      }
      return out
    }
  }
}

// Eases people apart where they crowd, so nobody walks through anybody. Returns new positions, same order.
// It depends only on where people are now, so it is repeatable, and it stays smooth even as two people meet exactly:
// walkers step to one side of their own heading (dx, dy), and that side never flips while they pass.
// Oncoming people each keep right. Going the same way, one goes left and the other right. Mark anyone who must not budge `fixed`.
export function spread(people, distance) {
  const cells = new Map(), key = (x, y) => Math.floor(x / distance) + ',' + Math.floor(y / distance)
  people.forEach((p, i) => { const k = key(p.x, p.y), e = [p, i]; cells.has(k) ? cells.get(k).push(e) : cells.set(k, [e]) })
  const rank = (p, i) => typeof p.id === 'string' ? hash(p.id) : i
  return people.map((p, n) => {
    if (p.fixed) return p
    let x = 0, y = 0
    const heading = Math.hypot(p.dx ?? 0, p.dy ?? 0)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [q, m] of cells.get(key(p.x + i * distance, p.y + j * distance)) ?? []) {
      if (q === p) continue
      const ex = p.x - q.x, ey = p.y - q.y, u = Math.hypot(ex, ey) / distance
      if (u >= 1) continue
      const near = (1 - u) ** 2, weight = q.fixed || !Math.hypot(q.dx ?? 0, q.dy ?? 0) ? 1.7 : 1
      const apart = near * (heading ? 1.2 : 1.6) * weight; x += ex * apart; y += ey * apart // straight apart: nothing at all when they coincide
      if (!heading) continue
      const along = ((p.dx ?? 0) * (q.dx ?? 0) + (p.dy ?? 0) * (q.dy ?? 0)) / heading, other = rank(p, n) < rank(q, m) || (rank(p, n) === rank(q, m) && n < m) ? 1 : -1
      const side = (1 - Math.max(0, along) + Math.max(0, along) * other) * near * distance * 0.5 * weight
      x -= p.dy / heading * side; y += p.dx / heading * side
    }
    const size = Math.hypot(x, y), most = distance * 0.8, k = size > 0 ? most * Math.tanh(size / most) / size : 1
    return { ...p, x: p.x + x * k, y: p.y + y * k }
  })
}

// A repeating curve through [hour, value] points, for rates and light. curve([[6, 0], [12, 40], [20, 5]])(13.5)
export function curve(points) {
  const p = [...points].sort((a, b) => a[0] - b[0])
  return hour => {
    const h = ((hour % 24) + 24) % 24
    let i = p.findIndex(q => q[0] > h)
    const a = i === -1 ? p.at(-1) : i === 0 ? [p.at(-1)[0] - 24, p.at(-1)[1]] : p[i - 1]
    const b = i === -1 ? [p[0][0] + 24, p[0][1]] : p[i]
    const u = (h - a[0]) / (b[0] - a[0] || 1)
    return a[1] + (b[1] - a[1]) * u * u * (3 - 2 * u)
  }
}
