// Installed before any painting scripts. Observe the final mix without changing
// its gain or routing an extra signal to the speakers. Keep only scalar levels.
export function installMeter() {
  const connect = AudioNode.prototype.connect
  const taps = new Map()
  let frames = []
  AudioNode.prototype.connect = function (dest, ...args) {
    const result = connect.call(this, dest, ...args)
    if (dest === this.context.destination && this.context instanceof AudioContext) {
      if (!taps.has(dest)) {
        const node = this.context.createAnalyser()
        node.fftSize = 32768
        taps.set(dest, { node, last: 0, samples: new Float32Array(node.fftSize) })
      }
      connect.call(this, taps.get(dest).node, args[0] ?? 0)
    }
    return result
  }
  // Read contiguous, non-overlapping blocks of the audio clock. A single
  // callback can recover eight blocks after an expensive WebGL frame.
  const block = 4096
  function sample() {
    for (const tap of taps.values()) {
      const { node, samples } = tap
      const ctx = node.context
      if (ctx.state !== 'running') continue
      const now = Math.floor(ctx.currentTime * ctx.sampleRate)
      const count = Math.min(Math.floor((now - tap.last) / block), samples.length / block)
      if (count <= 0) continue
      tap.last = now
      node.getFloatTimeDomainData(samples)
      for (let i = samples.length - count * block; i < samples.length; i += block) {
        let sum = 0
        for (let j = i; j < i + block; j++) sum += samples[j] ** 2
        frames.push(10 * Math.log10(sum / block + 1e-15))
      }
    }
    if (frames.length > 200) frames = frames.slice(-200)
  }
  setInterval(sample, 125)
  window.liveMeter = {
    reset() {
      frames = []
      for (const [dest, tap] of taps)
        tap.last = Math.ceil(dest.context.currentTime * dest.context.sampleRate)
    },
    reading() {
      sample()
      const states = [...taps.keys()].map(d => d.context.state)
      const levels = [...frames].sort((a, b) => b - a)
      return { states, count: levels.length, peak: levels[0], sustained: levels[5] }
    },
  }
}

export async function measure(page, label, floor, settle = 2000, attempts = 15, cue) {
  const silent = floor === null
  await page.waitForTimeout(settle)
  await page.evaluate(() => window.liveMeter.reset())
  if (cue) await cue()
  if (silent) attempts = Math.min(attempts, 5)
  let data
  for (let attempt = 0; attempt < attempts; attempt++) {
    await page.waitForTimeout(1100)
    data = await page.evaluate(() => window.liveMeter.reading())
    if (silent && data.states.length && data.states.every(s => s === 'suspended') && !data.count) return -150
    if (data.count < 10 || !data.states.length) continue
    if (silent ? data.peak < -90 : data.sustained > floor && data.states.includes('running'))
      return Math.round(silent ? data.peak : data.sustained)
    if (silent) break
  }
  throw Error(label + ' expected ' + (silent ? 'silence' : 'sustained output above ' + floor + ' dBFS') +
    ', got ' + JSON.stringify(data))
}
