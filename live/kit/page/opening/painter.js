// The brush at work, in a worker: while the page puts the living painting together, it has no hands free.
import { brush } from './brush.js'

const TAKES = 1900 // milliseconds for the whole picture
const HURRY = 500 // and for all of it once the living painting is waiting
let it, waiting = null, hurry = false, last = 0
const gaps = []

const image = data => createImageBitmap(new Blob([data]))

onmessage = async ({ data }) => {
  try {
    if (data.canvas) begin(data)
    if (data.fine) {
      if (it) it.fine(await image(data.fine))
      else waiting = data.fine
    }
    if (data.hurry) hurry = true
  } catch (error) { postMessage({ failed: String(error) }) }
}

async function begin({ canvas, small, tall, tone, rich }) {
  try {
    const picture = await image(small)
    canvas.width = Math.round(tall * picture.width / picture.height)
    canvas.height = tall
    const flat = new OffscreenCanvas(128, 72).getContext('2d', { willReadFrequently: true })
    flat.drawImage(picture, 0, 0, 128, 72)
    const made = brush(canvas, { tone, rich })
    if (!made) return postMessage({ failed: 'no graphics here' })
    made.small(picture, flat.getImageData(0, 0, 128, 72).data)
    made.warm()
    it = made
    if (waiting) it.fine(await image(waiting))
    waiting = null
    last = performance.now()
    postMessage({ begun: true })
    requestAnimationFrame(paint)
  } catch (error) { postMessage({ failed: String(error) }) }
}

function paint() {
  const now = performance.now()
  const gone = now - last
  last = now
  gaps.push(gone)
  // After a hitch the brush goes on where it was, as a painter would after lifting it. Only on a computer
  // that is slow all the time does it take bigger steps, so as not to take ages
  const slow = gaps.length > 5 && gaps.slice(-6).reduce((sum, gap) => sum + gap, 0) > 6 * 90
  it.to(it.stage + (slow ? gone : Math.min(gone, 60)) / (hurry ? HURRY : TAKES))
  if (it.stage < 1) return requestAnimationFrame(paint)
  postMessage({ finished: true, pictures: gaps.length, hitches: gaps.filter(gap => gap > 50).map(Math.round) })
}
