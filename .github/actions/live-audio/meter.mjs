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
        node.fftSize = 4096
        taps.set(dest, { node, samples: new Float32Array(node.fftSize) })
      }
      connect.call(this, taps.get(dest).node, args[0] ?? 0)
    }
    return result
  }
  setInterval(() => {
    let power = 0
    for (const { node, samples } of taps.values()) {
      if (node.context.state !== 'running') continue
      node.getFloatTimeDomainData(samples)
      let sum = 0
      for (const value of samples) sum += value * value
      power += sum / samples.length
    }
    frames.push(10 * Math.log10(power + 1e-15))
    if (frames.length > 200) frames.shift()
  }, 70)
  window.liveMeter = {
    reset() { frames = [] },
    reading() {
      // A single click, a frozen tab or one loud frame cannot pass.
      const states = [...taps.keys()].map(d => d.context.state)
      const levels = [...frames].sort((a, b) => b - a)
      return { states, count: levels.length, peak: levels[0], sustained: levels[5] }
    },
  }
}

export async function measure(page, label, floor, settle = 2000, attempts = 15) {
  const silent = floor === null
  await page.waitForTimeout(settle)
  await page.evaluate(() => window.liveMeter.reset())
  if (silent) attempts = Math.min(attempts, 5)
  let data
  for (let attempt = 0; attempt < attempts; attempt++) {
    await page.waitForTimeout(1100)
    data = await page.evaluate(() => window.liveMeter.reading())
    if (data.count < 10 || !data.states.length) continue
    if (silent ? data.peak < -90 : data.sustained > floor && data.states.includes('running'))
      return Math.round(silent ? data.peak : data.sustained)
    if (silent) break
  }
  throw Error(label + ' expected ' + (silent ? 'silence' : 'sustained output above ' + floor + ' dBFS') +
    ', got ' + JSON.stringify(data))
}
