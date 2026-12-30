// A little wooden radio at the open window. This is a score, not an
// archival broadcast. The painting supplies the repertoire and the radio EQ.
import { createSound } from './kit/page/sound/adaptive.js'
const titles = {
  stone: 'Warm Stone',
  eleven: 'After Eleven',
  jazz2: '2 (jazz)',
  jazz3: '3 (jazz)',
  still: 'Still Life',
  wet: 'Wetlands',
}
const songs = { stone: 'music/warm-stone.mp3', eleven: 'music/after-eleven.mp3' }
const playlists = {
  morning: ['stone', 'jazz2', 'jazz3'],
  day: ['jazz2', 'stone', 'jazz3'],
  dusk: ['jazz3', 'eleven', 'stone'],
  night: ['eleven', 'still', 'stone'],
  snow: ['still', 'stone', 'eleven'],
  wet: ['wet', 'eleven', 'still'],
  club: ['jazz3', 'stone', 'jazz2'],
  lights: ['stone', 'still', 'eleven'],
  sunday: ['stone', 'jazz2', 'still'],
}
const layers = [
  'plaza',
  'hushed',
  'leaves',
  'wind',
  'rain',
  'sill',
  'door',
  'start',
  'heel',
  'crunch',
  'car0',
  'car1',
  'car3',
  'car4',
  'car7',
]
function radio(ctx, out) {
  function filter(type, f, to, gain = 0) {
    const b = ctx.createBiquadFilter()
    b.type = type
    b.frequency.value = f
    b.Q.value = 0.62
    b.gain.value = gain
    b.connect(to)
    return b
  }
  return filter('highpass', 138, filter('peaking', 1280, filter('lowpass', 4250, out), 2.3))
}
export async function loadCorner(sound, say = () => {}, offline = false, phaseSeed = sound.shift) {
  const ctx = sound.ctx
  const read = async (key) => {
    const file = songs[key] ?? 'sounds/' + key + '.mp3'
    const r = await fetch(new URL(file, import.meta.url))
    if (!r.ok) throw Error('Missing audio ' + file)
    return ctx.decodeAudioData(await r.arrayBuffer())
  }
  const bank = { load: read }
  await Promise.all(
    [...layers, ...(offline ? Object.keys(titles) : [])].map(async (key) => {
      try {
        bank[key] = await read(key)
      } catch (err) {
        console.warn('Sound layer unavailable', key, err)
      }
    })
  )
  // The original procedural layers remain available if the recordings fail.
  const ready = layers.every((k) => bank[k])
  if (!ready) for (const k of layers) delete bank[k]
  sound.recorded = ready
  const voices = sound.G(2.05, sound.F('lowpass', 4150, sound.air))
  const weather = sound.G(1, sound.hush)
  const mix = createSound(ctx, bank, say, {
    titles,
    playlists,
    outputs: { street: weather, town: voices, music: radio(ctx, sound.music) },
    phaseSeed,
    profile: 'town',
  })
  mix.levels(0.79, 1.02)
  sound.mix = mix
  return mix
}
