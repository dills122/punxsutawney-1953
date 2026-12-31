// How finely to paint, so that this computer keeps up. The page begins with the lightest picture and only goes finer once the graphics card has shown that it can;
// and when it falls behind later on, it steps down at once. No drawing in here: pace.test.mjs tries it on make-believe computers.
/** pictures a second on a computer that cannot paint a moving picture at all */
export const SLIDES = .5
// how high the picture is at most, how wide the finest stroke should be (both in pixels), how sharp the sun's shadows are, pictures a second
const STEPS = [[1440, 1.5, 4096, 30], [1440, 2.25, 4096, 30], [1080, 2.25, 2048, 30], [900, 3.5, 2048, 30], [720, 3, 2048, 30], [720, 3, 2048, 20], [540, 3.6, 2048, 20], [400, 3.6, 1024, 15], [400, 3.6, 1024, SLIDES]]
/** the steps that make sense in a window of w by h, the finest first. cost: how much work one picture is, by its pixels and its strokes; a million strokes are as much as 2.2 million pixels */
export const ladder = (w, h, sharp = 1) => {
  const out = []
  for (const [most, stroke, sun, fps] of STEPS) {
    // a stroke thinner than a pixel cannot be seen, and there would be millions of them
    const tall = Math.min(h * sharp, most), fine = Math.max(2, Math.min(5, Math.floor(Math.log2(tall / 30 / stroke) + .35))), cost = tall * tall * w / h / 1e6 + 2.2 * .0012 * w / h * 4 ** fine, last = out.at(-1)
    if (!last || cost < last.cost * .97 || fps < last.fps) out.push({ h: tall, k: tall / h, fine, sun, fps, cost })
  }
  return out
}
const middle = (l, k) => [...l].sort((a, b) => a - b)[Math.floor(l.length * k)]
export class Pace {
  /** floor: never finer than this step, for a graphics card that has given up before */
  constructor(rungs, floor = 0) { this.rungs = rungs; this.floor = this.top = Math.min(floor, rungs.length - 1); this.at = Math.max(this.top, rungs.length - 2); this.tries = 0; this.patience = 450; this.known = new Map(); this.#afresh() }
  #afresh() { this.n = this.late = this.stuck = 0; this.last = [] }
  #to(at) { this.at = Math.max(this.top, Math.min(this.rungs.length - 1, at)); this.#afresh() }
  /** the window has another size now */
  moved(rungs) { this.rungs = rungs; const last = rungs.length - 1; this.known.clear(); this.floor = Math.min(this.floor, last); this.top = Math.min(this.top, last); this.#to(this.at) }
  /** how long a picture would take at another step, if it took this long at the present one. Some of that time does not depend on the size: how much, a picture of another size has shown */
  guess(ms, to) { const now = this.rungs[this.at].cost; let fixed = .3 * ms, far = .15 * now; for (const [cost, was] of this.known) if (Math.abs(cost - now) > far) { far = Math.abs(cost - now); fixed = Math.max(0, Math.min(.9 * ms, ms - now * (ms - was) / (now - cost))) } return fixed + (ms - fixed) * this.rungs[to].cost / now }
  /** the finest step that leaves the computer some air */
  fit(ms) { for (let i = this.top; i < this.rungs.length; i++) if (this.guess(ms, i) <= 750 / this.rungs[i].fps) return i; return this.rungs.length - 1 }
  /** before anything is shown: how long a picture took at the present step. True once the right step is found */
  tried(ms) { const to = this.fit(ms), up = to < this.at; this.known.set(this.rungs[this.at].cost, ms); if (to !== this.at) this.#to(to); return !up || ++this.tries > 5 }
  /** while it runs: how long the last picture took, from its start until the graphics card was done with it. True if the step has changed */
  took(ms) {
    const was = this.at, due = 1000 / this.rungs[was].fps; if (++this.n < 2) return false // the first one after a change also sets things up
    this.late += ((ms > .85 * due) - this.late) * (ms > 1.6 * due ? .1 : .028); /* a little late for a second is no matter */ this.stuck = ms > 3 * due ? this.stuck + 1 : 0; this.last.push(ms); if (this.last.length > 60) this.last.shift()
    if (was < this.rungs.length - 1 && (this.stuck > 1 || this.n > 11 && this.late > .6)) { const to = Math.max(was + 1, this.fit(this.stuck > 1 ? ms : middle(this.last, .5))); this.top = Math.min(to, this.rungs.length - 1); this.#to(to) }
    else if (was > this.top && this.n > 90 && this.guess(middle(this.last, .9), was - 1) < 700 / this.rungs[was - 1].fps) this.#to(was - 1)
    else if (this.n > this.patience && this.top > this.floor) { this.top = this.floor; this.patience *= 2; this.n = 90 } // whatever slowed it down may be over: it may work its way up again, after a longer wait each time
    return this.at !== was
  }
}
