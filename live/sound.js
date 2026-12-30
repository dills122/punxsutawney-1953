// What the corner sounds like from where you are looking. Two sounds with a volume each: the street (air, cars, birds, rain) and the town (people, the church bell, trains, coal down the chute, Eddie). Music has a third and comes from music.js.
// Everything follows the picture: a car is heard where it is seen, coal rattles as it leaves the shovel, the bell strikes the hour, and leaning in brings a place closer. The recorded layers follow the same action as the sounds made in noises.js.
import { Corner } from './corner.js'
import { dice } from './people.js'
import { weekday, eve, fourth } from './hours.js'
import { shells } from './fireworks.js'
import { DEFAULT_STREET_VOLUME, soundFrame } from './kit/page/sound/adaptive.js'
import { COAL, NEWS } from './spots.js'
// The same tapered gain curve applies to the initial levels and subsequent slider changes.
const strength = (v) => 1.6 * v * v
export const KINDS = ['air', 'talk-a', 'engine', 'room', 'rain-a', 'rain-b', 'sparrows', 'robins', 'crickets', 'bell', 'whistle', 'chuff', 'coal', 'doorbell', 'bark', 'call', 'toot', 'cheer', 'thunder']
const roll = dice('sound'), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ramp = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k) }, mix = (a, b, k) => a + (b - a) * k, CORNER = [-15, -9.5, 1], CARS = 5, BEAT = 4.4 // the coal man's rhythm, as in regulars.js
export class Sound {
  // ctx: where to play. season: summer, autumn or winter. shift: where to begin in the endless list of chances
  constructor(ctx, season, shift = 0) {
    this.corner = new Corner(season); this.follow = true; this.shots = new Set(); this.heard = {}; this.ctx = ctx; this.season = season; this.shift = shift; this.takes = {}; this.voices = []; this.slot = {}; this.on = false; this.volume = { music: 0, street: DEFAULT_STREET_VOLUME, town: DEFAULT_STREET_VOLUME }
    const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g }, F = (type, f, to, q = .5) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b }; Object.assign(this, { G, F })
    const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -16; soft.knee.value = 12; soft.ratio.value = 6; soft.attack.value = .01; soft.release.value = .4; const limit = ctx.createWaveShaper()
    limit.curve = Float32Array.from({length:8193}, (_,i) => { const v=i/4096-1; return Math.abs(v)<=.56 ? v : Math.sign(v)*(.56+.33*Math.tanh((Math.abs(v)-.56)/.33)) })
    soft.connect(limit); limit.connect(ctx.destination); this.master = G(0, soft); this.music = G(0, this.master)
    // the street, muffled by snow; the town, the same, with the echo of the hills on what is far away
    this.street = G(strength(this.volume.street), this.master); this.hush = F('lowpass', 16000, this.street); this.town = G(strength(this.volume.town), this.master); this.air = F('lowpass', 9000, this.town); this.room = ctx.createConvolver(); this.chute = F('lowpass', 3000, this.air); this.wet = G(.5, this.room); this.room.connect(this.air); this.echo = ctx.createConvolver(); this.farRoom = G(.3, this.echo); this.echo.connect(this.hush)
  }
  /** a sound has arrived from the makers */
  add({ kind, rate, loop, takes }) {
    const { ctx, G, F } = this, bufs = takes.map((t) => { const b = ctx.createBuffer(t.length, t[0].length, rate); t.forEach((x, i) => b.copyToChannel(x, i)); return b }); this.takes[kind] = bufs; if (kind === 'room') { this.room.buffer = this.echo.buffer = bufs[0]; return } if (!loop) return
    const play = (to, speed = 1, from = 0) => { const s = ctx.createBufferSource(); s.buffer = bufs[0]; s.loop = true; s.playbackRate.value = speed; s.connect(to); s.start(ctx.currentTime, from % bufs[0].duration); return s }
    if (kind === 'air') { // the far city as a low hum, nearer streets above it, wind in the leaves, and the tires of whatever drives by
      this.hum = G(0, this.hush); play(F('lowpass', 150, this.hum), .5); this.murmur = G(0, this.hush); const band = F('bandpass', 420, this.murmur, .6); play(band, .83, 5); this.leaves = G(0, this.hush); this.leafy = F('bandpass', 3000, this.leaves, .5); play(this.leafy, 1, 9)
      for (let i = 0; i < CARS; i++) { const pan = ctx.createStereoPanner(), g = G(0, pan), low = F('lowpass', 190, G(1.6, g)), tires = F('bandpass', 900, G(.8, g), .55), hiss = G(0, g), spray = F('highpass', 2400, hiss); pan.connect(this.hush); play(low, .71 + .05 * i, i * 3.1); play(tires, 1 + .04 * i, i * 2.3 + 1); play(spray, 1.1 + .03 * i, i * 1.7); const v = { id: null, g, pan, tires, hiss, level: 0 }; this.voices.push(v); if (this.motor) this.#motor(v) } }
    if (kind === 'talk-a') { this.talk = G(0, this.air); play(F('highpass', 190, this.talk), 1, 3); this.talk.connect(this.wet) }
    if (kind === 'engine') { this.motor = bufs[0]; for (const v of this.voices) this.#motor(v) }
    if (kind.startsWith('rain')) { const g = this[kind] = G(0, this.hush); play(F('highpass', 520, g), kind === 'rain-a' ? 1 : .94) }
    if (kind === 'crickets') { this.crickets = G(0, this.hush); play(this.crickets) }
  }
  // an engine for each car that is heard. It turns faster as the car does
  #motor(v) { const s = this.ctx.createBufferSource(); s.buffer = this.motor; s.loop = true; v.motor = s.playbackRate; s.connect(this.G(.62, v.g)); s.start(this.ctx.currentTime, 2.1 * this.voices.indexOf(v)) }
  /** turn everything on or off, over a moment */
  #release() {
    const now=this.ctx.currentTime
    for(const {s,g} of this.shots) { g.gain.setTargetAtTime(0,now,.04);s.stop(now+.22) }
    this.shots.clear()
    this.mix?.reset()
  }
  play(on) { if(!on)this.#release(); this.on = on; const { master, ctx } = this, now = ctx.currentTime; master.gain.cancelScheduledValues(now); master.gain.setTargetAtTime(on ? 1 : 0, now, on ? .7 : .18) }
  /** which: music, street or town; v: 0 to 1 as on the slider */
  loud(which, v) { this.volume[which] = v; this[which].gain.setTargetAtTime(strength(v), this.ctx.currentTime, .06) }
  #to(param, v, soft = .5) { if (param) param.setTargetAtTime(v, this.ctx.currentTime, soft) }
  // one short sound: which take, how loud, where, how fast, where to, and how it echoes
  #once(kind, take, at, gain, pan, speed, to, echo) { const { ctx } = this, b = this.takes[kind]?.[take]; if (!b || gain < .0004) return; const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = b; s.playbackRate.value = speed; g.gain.value = gain; p.pan.value = clamp(pan, -1, 1); s.connect(g).connect(p).connect(to); if (echo) p.connect(echo); this.heard[kind]=(this.heard[kind]??0)+1; const shot={s,g};this.shots.add(shot);s.start(at); s.onended = () => {this.shots.delete(shot);p.disconnect()} }
  // chances come in slots of time, so that a sound never depends on how often we are asked
  #each(name, long, f) { const now = this.ctx.currentTime, n = Math.floor((now + .4) / long); if (this.slot[name] === undefined) this.slot[name] = n; for (let k = Math.max(this.slot[name] + 1, n - 3); k <= n; k++) f(k + this.shift, Math.max(now, (k + roll(name, k + this.shift, 'at')) * long)); this.slot[name] = Math.max(this.slot[name], n) }
  /** all: the hour, counting on from day to day; t: the walking clock; town: { truck, boy, dog }, who is out just now; view { cx, cy, h, w } ; cars [{ id, x, y, v }] ; D the light and weather of the moment; place: from the street to the picture; quick: the clock is running fast */
  tick(input) {
    const { all, t = 0, town = {}, D, place, quick, moving=true }=input
    const {scene,view,bells,engines,shifted}=this.corner.sample(input,this.follow)
    if(shifted||(!moving&&this.moving))this.#release()
    this.moving=moving
    if(shifted){this.was=undefined;this.shovel=undefined}
    this.mix?.update(scene)
    const synthetic=this.recorded?0:1
    // The generated layers have the same quiet gaps as the recorded ones.
    const normalized = this.mix?.status() ?? soundFrame(scene)
    const activity = normalized.activity
    const motor = (this.recorded ? .3 : 1) * (activity.traffic || .66)
    const city = clamp(engines.reduce((sum, o) => sum + o.g, 0))
    const hour = ((all % 24) + 24) % 24, now = this.ctx.currentTime, soft = quick ? 1.2 : .5, winter = this.season === 'winter', white = winter ? 1 : 0, rain = D.rain ?? 0, close = clamp(1 - Math.log(Math.max(.07, view.h)) / Math.log(.07)), near = 1 - close, dark = clamp(D.lamps ?? 0)
    this.#to(this.hush.frequency, mix(15000, 2600, white), soft)
    // Even without the recordings, road hum comes from moving traffic. Wind is independent.
    const gust = .55 + .45 * Math.sin(now * .083 + 2 * Math.sin(now * .031)) * Math.sin(now * .047 + 1); this.#to(this.hum?.gain, synthetic * .19 * city * mix(1, .8, white) * mix(.75, 1, near) * (.9 + .1 * gust), soft); this.#to(this.murmur?.gain, synthetic * .075 * city * mix(1, .55, white) * (.8 + .2 * gust), soft)
    this.#to(this.leaves?.gain, synthetic * (winter ? .012 : this.season === 'autumn' ? .03 : this.season === 'spring' ? .014 : .02) * gust * gust * mix(1.25, .8, near), 1); this.#to(this.leafy?.frequency, 2300 + 1500 * gust, 1)
    this.#to(this['rain-a']?.gain, synthetic * .19 * rain ** .8 * mix(1.25, .8, near), soft); this.#to(this['rain-b']?.gain, synthetic * .15 * rain ** 1.4 * mix(1.35, .7, near), soft)
    const warm = this.season === 'summer' ? 1 : this.season === 'autumn' ? .22 : 0; this.#to(this.crickets?.gain, .075 * warm * ramp(21.2, 22.4, hour < 6 ? hour + 24 : hour) * (1 - ramp(28.2, 29.6, hour < 6 ? hour + 24 : hour)) * (1 - ramp(.02, .15, rain)) * mix(1.2, .5, near), soft)
    // cars: the ones nearest to where we look get a voice; a voice changes hands only once it has faded
    if (this.voices.length) { const list = engines.sort((a, b) => b.g - a.g).slice(0, CARS), free = new Map(list.map((o) => [o.c.id, o]))
      for (const v of this.voices) { const o = free.get(v.id); if (o) { v.gone=undefined; free.delete(v.id); v.level = o.g; this.#to(v.g.gain, o.g * .3 * motor, .22); this.#to(v.pan.pan, o.pan, .22); this.#to(v.tires.frequency, 520 + 70 * o.c.v, .3); this.#to(v.motor, .62 + .085 * o.c.v, .35); this.#to(v.hiss.gain, 1.5 * (D.wet ?? 0) * clamp(o.c.v / 6), .3) } else if (v.id !== null) { this.#to(v.g.gain, 0, .35); v.gone ??= now; if (now - v.gone > 2.2) { v.id = null; v.gone = undefined } } }
      for (const [id, o] of free) { const v = this.voices.find((q) => q.id === null); if (!v) break; v.id = id; v.gone = undefined; v.pan.pan.setValueAtTime(o.pan, now) } }
    // people on the sidewalk by the five-and-tens, as many as are out
    const by = (p, wide = .17, least = .1) => { const a = place(p), d = Math.hypot(a[0] - view.cx, a[1] - view.cy, .7 * view.h); return { g: least + (1 - least) / (1 + (d / wide) ** 2), pan: clamp((a[0] - view.cx) / Math.max(.3, view.w) * 1.2, -.8, .8) } }, c = by(CORNER, .24, .14); this.#to(this.air.frequency, mix(8500, 2600, white), soft)
    this.#to(this.talk?.gain, synthetic * .14 * c.g * activity.murmur * (normalized.feet / 8) * (1 - .6 * rain) * mix(1, .6, white), activity.murmur ? soft : .3); this.#to(this.wet.gain, mix(.5, .75, near), soft); const was = this.was; this.was = all
    if (this.on && moving && !quick) { const sunday = weekday(all) === 0, far = mix(1, .75, close), strike = (at, big) => this.#once('bell', 0, at, 1.48 * big * far, -.35, 1, this.air, this.farRoom)
      // the church bell, up the hill: every hour from seven to ten, and for a good minute before the services on Sunday
      if (was !== undefined && all > was && all - was < .01 && Math.floor(all) > Math.floor(was) && hour > 6.9 && hour < 22.2) for (let k = 0, n = (Math.floor(hour) + 11) % 12 + 1; k < n; k++) strike(now + .1 + 2.7 * k, .25)
      // thunder: a flash is seen at once, and heard three seconds later for every kilometre; far off it only rolls
      if (was !== undefined && all > was && all - was < .01) for (const s of D.thunder ?? []) { const at = s.at + 2.9 * s.far / 3600; if (at > was && at <= all) this.#once('thunder', s.far < 2.3 ? s.n % 2 : 2 + s.n % 4, now + .05, .95 / (1 + (s.far / 3.2) ** 1.5) * mix(1, .85, close), -.55 * s.side, .92 + .14 * roll('thunder', s.n), s.far < 2.3 ? this.air : this.hush, this.farRoom) }
      // the Fourth: a thump for each, two and a half seconds after it opens
      if (fourth(all) && !(rain > .05) && was !== undefined && all > was && all - was < .01) { const step = (all - was) * 3600; for (const s of shells(all)) if (s.q >= 2.5 && s.q - step < 2.5) this.#once('thunder', 2 + s.k % 4, now + .05, .42 * s.big, clamp((s.x - .89) * .9, -.6, .6), 1.75 + .4 * roll('shell', s.k), this.air, this.farRoom) }
      // New Year's Eve: twelve strokes, and then it rings for as long as anybody can pull the rope; the people on the corner, their horns, and a car or two
      const late = eve(all); if (late != null) { const q = late * 3600, crowd = by([-17, -9.5, 1.5], .30, .22), other = by([16, -9.5, 1.5], .30, .22), some = (f) => f < .55 ? crowd : other; if (was !== undefined && all > was && all - was < .01 && late >= 0 && late - (all - was) < 0) { for (let k = 0; k < 12; k++) strike(now + .1 + 2.0 * k, .25); for (const [i, w] of [crowd, other].entries()) this.#once('cheer', i, now + .35 + .3 * i, .62 * w.g, w.pan, 1 - .04 * i, this.air, this.farRoom) }
        if (q > 25 && q < 150) this.#each('ringing', 1.45, (k, when) => this.#once('bell', 0, when, (k % 2 ? .18 : .24) * far * (1 - ramp(120, 150, q)), -.35, k % 2 ? 1.122 : 1, this.air, this.farRoom))
        if (q > 9 && q < 60) this.#each('cheer', 7, (k, when) => { if (roll('cheer', k) < .75) { const w = some(roll('cheer', k, 'who')); this.#once('cheer', k & 1, when, .34 * w.g * (1 - ramp(30, 60, q)), w.pan, .92 + .16 * roll('cheer', k, 'pitch'), this.air, this.farRoom) } })
        const party = q < 0 ? .10 * ramp(-4200, -1200, q) * (1 - ramp(-22, -14, q)) : (1 - ramp(50, 130, q)) * .85 + .16 * (1 - ramp(500, 1500, q)); if (party > .01) this.#each('toot', .55, (k, when) => { if (roll('toot', k) < party) { const w = some(roll('toot', k, 'who')); this.#once('toot', Math.floor(roll('toot', k, 'which') * 8), when, .10 * w.g * (.4 + .6 * roll('toot', k, 'loud')), clamp(w.pan + .3 * (roll('toot', k, 'pan') - .5), -1, 1), .9 + .25 * roll('toot', k, 'pitch'), this.air, this.farRoom) } }) }
      if (sunday && [[8.9, 8.93], [10.9, 10.94], [18.9, 18.93]].some(([a, b]) => hour > a && hour < b)) this.#each('ringing', 1.55, (k, when) => this.#once('bell', 0, when, (k % 2 ? .18 : .24) * far, -.35, k % 2 ? 1.122 : 1, this.air, this.farRoom))
      // the railroad runs along the creek, behind the stores: a whistle for the crossing, then a train of coal
      if (was !== undefined && all > was && all - was < .01) { const day = Math.floor(all / 24); for (let i = 0; i < 24; i++) { const at = day * 24 + i + .1 + .62 * roll('train', day, i); if (at > was && at <= all && roll('train', day, i, 'runs') < .8) { const g = .1 + .1 * roll('train', day, i, 'near'); this.#once('whistle', Math.floor(roll('train', day, i, 'which') * 3), now + .2, g * far, .3, .94 + .1 * roll('train', day, i, 'pitch'), this.air, this.farRoom); this.#once('chuff', 0, now + 9, g * 1.5 * far, .35, 1, this.air, this.farRoom) } } }
      // coal, one shovelful at a time, exactly as it is thrown
      const T = town.truck, n = Math.floor(t / BEAT), f = t / BEAT - n; if (T && !T.V.supper && T.since > 11.2 && T.left > 9 && n % 7 <= 4 && n !== this.shovel && f < .55) { this.shovel = n; const w = by([COAL.x - 2.5, -7, 1.5], .16, .16); this.#once('coal', Math.floor(roll('coal', n) * 8), now + (.68 - f) * BEAT, 1.28 * w.g * (.7 + .5 * roll('coal', n, 'loud')), w.pan, .9 + .2 * roll('coal', n, 'speed'), this.chute, this.wet) }
      // Eddie, selling; Duke, now and then; the bells on the shop doors
      if (town.boy) this.#each('call', 13, (k, when) => { if (roll('call', k) < .62) { const w = by([NEWS.boy.x, NEWS.boy.y, 1.3], .16, .2), v = .2 * w.g * (.7 + .4 * roll('call', k, 'loud')), q = Math.floor(roll('call', k, 'which') * 6); this.#once('call', q, when, v, w.pan, .97 + .06 * roll('call', k, 'pitch'), this.air, this.farRoom); if (roll('call', k, 'twice') < .5) this.#once('call', (q + 1) % 6, when + 1.9, v * .85, w.pan, .97 + .06 * roll('call', k, 'pitch'), this.air, this.farRoom) } })
      if (town.dog) this.#each('bark', 41, (k, when) => { if (roll('bark', k) < .4) { const w = by([town.dog[0], town.dog[1], .5], .16, .2); this.#once('bark', Math.floor(roll('bark', k, 'which') * 5), when, .15 * w.g, w.pan, .95 + .1 * roll('bark', k, 'pitch'), this.air, this.farRoom) } })
      if (bells.length && now-(this.lastBell??-10)>2.8) {
        const b=bells[0];this.lastBell=now
        this.#once('doorbell',Math.floor(roll('bell',b.id)*5),now,.068*b.gain,b.x,.96+roll('tone',b.id)*.1,this.air,this.wet)
      }
      // birds: sparrows while it is light, robins around sunrise and sunset; fewer in the cold, none in the rain
      const light = 1 - ramp(.05, .6, dark), some = { spring: .62, summer: .5, autumn: .3, winter: .1 }[this.season] * light * (1 - ramp(.02, .2, rain)) * (1 - .7 * (D.snow ?? 0)), early = this.season === 'summer' || this.season === 'spring' ? Math.max(ramp(4.7, 5.3, hour) * (1 - ramp(7.5, 9, hour)), ramp(19.6, 20.4, hour) * (1 - ramp(21.2, 21.6, hour))) : 0
      this.#each('sparrow', .9, (k, when) => { if (roll('sparrow', k) < some * (.35 + .65 * roll('flock', Math.floor(k / 9)))) this.#once('sparrows', Math.floor(roll('sparrow', k, 'which') * 12), when, .1 * mix(1, .5, near) * (.2 + .8 * roll('sparrow', k, 'loud') ** 2), 1.7 * roll('sparrow', k, 'pan') - .85, .88 + .24 * roll('sparrow', k, 'speed'), this.hush, this.farRoom) })
      this.#each('robin', 2.6, (k, when) => { if (roll('robin', k) < .75 * early * (1 - ramp(.02, .2, rain))) this.#once('robins', Math.floor(roll('robin', k, 'which') * 7), when, .1 * (.3 + .7 * roll('robin', k, 'loud')), 1.4 * roll('robin', Math.floor(k / 6), 'pan') - .7, .92 + .16 * roll('robin', k, 'speed'), this.hush, this.farRoom) }) }
  }
}
