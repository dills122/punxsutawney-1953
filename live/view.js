// Where we look: leaning in, stepping back, looking around. x, y from the bottom left and the height seen, all in heights of the whole picture.
import { ASPECT } from './stage.js'
const CLOSE = .1, MIDDLE = { cx: ASPECT / 2, cy: .5, h: 1 }, most = (a) => Math.min(1, ASPECT / a)
/** the part of the picture that is seen, for a window a times as wide as it is high */
export const framed = (v, a) => { const h = Math.min(most(a), Math.max(CLOSE, v.h)), w = h * a; return { h, w, x: Math.max(0, Math.min(ASPECT - w, v.cx - w / 2)), y: Math.max(0, Math.min(1 - h, v.cy - h / 2)) } }
export class View {
  constructor() { this.goal = { ...MIDDLE }; this.now = { ...MIDDLE }; this.whole = false; this.place() }
  /** where the picture sits on the page: all over it, or whole, with room left over */
  place() { let w = innerWidth, h = innerHeight; const a = w / h; if (this.whole) a > ASPECT ? w = h * ASPECT : h = w / ASPECT; this.box = { w, h, x: (innerWidth - w) / 2, y: (innerHeight - h) / 2 }; this.a = w / h; this.hold(); return this.box }
  hold() { const f = framed(this.goal, this.a); this.goal = { h: f.h, cx: f.x + f.w / 2, cy: f.y + f.h / 2 } }
  /** k below 1 leans in, toward a point given in shares of the window from its top left */
  zoom(k, px = .5, py = .5) { const f = framed(this.goal, this.a), x = f.x + px * f.w, y = f.y + (1 - py) * f.h, h = Math.min(most(this.a), Math.max(CLOSE, f.h * k)); this.goal = { h, cx: x + (.5 - px) * h * this.a, cy: y - (.5 - py) * h }; this.hold() }
  /** the same, toward a point on the page */
  at(k, x, y) { this.zoom(k, (x - this.box.x) / this.box.w, (y - this.box.y) / this.box.h) }
  drag(dx, dy) { const f = framed(this.goal, this.a); this.goal.cx -= dx / this.box.w * f.w; this.goal.cy += dy / this.box.h * f.h; this.hold() }
  move(x, y) { this.goal.cx += x * this.goal.h; this.goal.cy += y * this.goal.h; this.hold() }
  home() { this.goal = { ...MIDDLE }; this.hold() }
  jump() { this.now = { ...this.goal } }
  /** glide there; soft: how lazily, in ms */
  step(gone, soft) { const k = 1 - Math.exp(-Math.min(gone, 100) / soft), { goal, now } = this; now.h *= (goal.h / now.h) ** k; now.cx += (goal.cx - now.cx) * k; now.cy += (goal.cy - now.cy) * k; return framed(now, this.a) }
  /** the part of the picture on the page just now */
  get seen() { return framed(this.now, this.a) }
  get settled() { const { goal, now } = this; return Math.hypot(goal.cx - now.cx, goal.cy - now.cy, goal.h - now.h) < 2e-4 * now.h }
  get percent() { return Math.round(100 * most(this.a) / this.goal.h) }
  get out() { return this.goal.h > most(this.a) * .999 }
  get close() { return this.goal.h < CLOSE * 1.001 }
}
