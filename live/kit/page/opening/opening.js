// How a painting opens. Its finished picture is painted in front of the visitor while everything else is on its
// way; then the living painting takes its place, and people walk in. If the living one cannot run, the picture stays.

const nap = ms => new Promise(done => setTimeout(done, ms))
const WORDS = {
  opening: 'The painting is opening',
  slow: 'The living painting is still on its way.',
  still: 'It hangs still today.',
  lost: 'The painting did not arrive.',
  again: 'Try again'
}

export class Opening {
  #root; #files; #picture; #style; #words; #box; #worker; #shown = []; #name = null; #story = {}

  /**
   * files: a Files. picture: () => the name of the finished picture for this moment, as prepare.mjs made it.
   * tones: their colours, from the same list. style: 'painted', or 'blur' for a picture that only comes into focus.
   * words: any of WORDS. canvas: where the living painting is drawn. patience: when to say that it takes long.
   */
  constructor({ files, picture, tones = {}, style = 'painted', words = {}, canvas, root = canvas.parentElement, patience = 10000 }) {
    this.#files = files
    this.#picture = picture
    this.#style = style
    this.#words = { ...WORDS, ...words }
    this.#root = root
    this.tones = tones
    this.patience = patience
    this.stage = document.body.dataset.opening = 'painting'
    canvas.classList.add('po-living')
    this.#box = Object.assign(document.createElement('p'), { className: 'po-words po-quiet' })
    this.#box.setAttribute('role', 'status')
    this.#box.textContent = this.#words.opening
    canvas.after(this.#box)
  }

  /** On a phone, or where somebody asked the browser to save data: fetch what is only for leaning in when somebody leans in */
  get sparing() { return touch() || !!navigator.connection?.saveData }

  /** when each stage was reached, in milliseconds since the page was asked for */
  get story() { return { ...this.#story } }
  #mark(name, more) {
    if (name in this.#story) return
    this.#story[name] = Math.round(performance.now())
    Object.assign(this.#story, more)
    performance.mark('opening:' + name, { detail: more }) // try.mjs reads these
  }

  /**
   * Begin with the picture. Settles when it can be seen or half a second later: it is small, and whatever else the
   * painting needs would only hold it up. wanted: the files the living painting needs. If they are all here from
   * an earlier visit it will be ready in a moment, and there is no time to paint.
   */
  async hang(wanted = []) {
    const name = this.#name = this.#picture()
    this.#root.style.backgroundColor = this.tones[name] ?? ''
    const small = this.#files.get(`stills/${name}-s.webp`, 'high')
    const fine = this.#files.get(`stills/${name}.webp`, 'high')
    for (const file of [small, fine]) file.catch(() => {})
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const again = await this.#files.kept(wanted)
    const how = this.#style === 'painted' && !calm && !again && canPaint() ? 'painted' : 'blur'
    this.#mark('asked', { again, style: how })
    this.#root.classList.toggle('po-quick', again)
    setTimeout(() => this.stage === 'painting' && this.#say('slow'), this.patience)
    const seen = (how === 'painted' ? this.#paint(small, fine).catch(() => {
      this.#mark('unpainted', { style: 'blur' })
      return this.#focus(small, fine)
    }) : this.#focus(small, fine)).then(() => this.#mark('picture'), () => {})
    await Promise.race([seen, nap(500)])
  }

  /** stroke by stroke, beside the page. A computer that needs a second to pick up the brush gets the picture out of a blur */
  async #paint(small, fine) {
    const canvas = document.createElement('canvas')
    const paper = canvas.transferControlToOffscreen()
    const worker = this.#worker = new Worker(new URL('./painter.js', import.meta.url), { type: 'module' })
    try {
      await new Promise((begun, failed) => {
        worker.onerror = () => failed(Error('the brush could not start'))
        worker.onmessage = ({ data }) => {
          if (data.failed) failed(Error(data.failed))
          if (data.begun) begun()
          if (data.finished) this.#mark('finished', { pictures: data.pictures, hitches: data.hitches })
        }
        small.then(data => {
          // as tall as the window needs, and never taller than the finished picture is worth
          const sharp = Math.min(devicePixelRatio, 1.5)
          const tall = Math.round(Math.min(touch() ? 720 : 1080, Math.max(innerHeight, innerWidth * 9 / 16) * sharp))
          worker.postMessage({ canvas: paper, small: data, tall, tone: rgb(this.tones[this.#name]), rich: touch() ? 0.6 : 1 }, [paper])
          fine.then(data => worker.postMessage({ fine: data }), () => {}) // copies: if the brush fails, the pictures are still wanted here
          setTimeout(() => failed(Error('the brush takes too long')), 900)
        }, failed)
      })
    } catch (error) {
      worker.terminate()
      this.#worker = null
      throw error
    }
    this.#show(canvas)
  }

  /** out of a blur */
  async #focus(small, fine) {
    const place = async (file, soft) => {
      const image = await picture(await file)
      image.classList.add(soft ? 'po-soft' : 'po-sharp')
      if (this.stage === 'painting') this.#show(image)
    }
    const soft = place(small, true).catch(() => {})
    await place(fine, false)
    await soft
  }

  #show(element, next) {
    element.classList.add('po-picture')
    if (next) element.classList.add('po-next')
    element.setAttribute('aria-hidden', 'true')
    // a soft one that comes late goes behind the sharp one
    if (element.classList.contains('po-soft') || !this.#shown.length) this.#root.prepend(element)
    else this.#shown.at(-1).after(element)
    this.#shown.push(element)
    element.getBoundingClientRect() // so that it fades in
    element.classList.add('po-here')
  }

  #clear(all = true) {
    for (const element of this.#shown.splice(0, this.#shown.length - (all ? 0 : 1))) {
      element.remove()
      if (element.src) URL.revokeObjectURL(element.src)
    }
  }

  #say(what, ...more) {
    this.#box.classList.toggle('po-quiet', what === null)
    this.#box.replaceChildren(what ? this.#words[what] : '', ...more)
  }

  /** The living painting has drawn its first picture, in the same place. It fades in over the finished one */
  living() {
    if (this.stage !== 'painting') return
    this.#mark('living')
    this.stage = document.body.dataset.opening = 'living'
    this.#worker?.postMessage({ hurry: true })
    this.#say(null)
    setTimeout(() => {
      if (this.stage !== 'living') return
      this.#worker?.terminate()
      this.#worker = null
      this.#clear()
    }, 1900)
  }

  /**
   * Somebody comes in who was not in the picture a moment ago. Call it just before they are drawn for the first
   * time: a copy of the picture without them lies over the canvas and fades. Without a canvas nothing fades.
   */
  arrive(canvas) {
    this.#mark('people')
    if (!canvas) return // they were quick, and come with the picture
    const veil = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height, className: 'po-veil' })
    const moves = ['pointerdown', 'wheel', 'keydown']
    const off = () => {
      veil.remove()
      for (const move of moves) removeEventListener(move, off, true)
    }
    veil.setAttribute('aria-hidden', 'true')
    veil.style.cssText = canvas.style.cssText + ';position:absolute'
    veil.getContext('2d').drawImage(canvas, 0, 0)
    canvas.after(veil)
    veil.onanimationend = off
    setTimeout(off, 3000)
    // the view is about to move: a picture that stands still would show twice
    for (const move of moves) addEventListener(move, off, { capture: true, passive: true })
  }

  /**
   * The living painting cannot run here: the finished picture stays on the wall, and follows the hour.
   * say: 'still', or words of the painting's own. more: elements to put beside them, such as a link to its films.
   */
  async hold(say = 'still', ...more) {
    if (this.stage === 'still') return
    this.#mark('still')
    this.stage = document.body.dataset.opening = 'still'
    this.#worker?.postMessage({ hurry: true })
    if (!(say in WORDS)) this.#words.own = say
    const again = Object.assign(document.createElement('button'), { textContent: this.#words.again, onclick: () => location.reload() })
    const turn = async () => {
      const name = this.#picture()
      // an image, not the painted canvas: whatever stopped the living painting may take that away too
      if (this.#shown.at(-1)?.src && name === this.#name) return
      const image = await picture(await this.#files.get(`stills/${name}.webp`))
      const later = name !== this.#name
      this.#name = name
      this.#show(image, later)
      setTimeout(() => this.#clear(false), 6000)
    }
    await nap(0) // a picture that is just arriving goes first
    const hangs = await turn().then(() => true, () => this.#shown.length > 0)
    this.#say(hangs ? (say in WORDS ? say : 'own') : 'lost', ' ', ...more, again)
    setInterval(() => turn().catch(() => {}), 60000)
    if (!navigator.onLine) addEventListener('online', () => location.reload(), { once: true })
  }

  /** Once everybody is in and nobody waits for anything: keep these files for the next visit, and the picture too */
  async remember(names) {
    const n = await this.#files.remember([`stills/${this.#name}-s.webp`, `stills/${this.#name}.webp`, ...names])
    this.#mark('remembered', { kept: n })
  }
}

const touch = () => matchMedia('(pointer: coarse)').matches
const canPaint = () => typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype
const rgb = tone => tone ? [1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16) / 255) : undefined

async function picture(data) {
  const image = Object.assign(new Image(), { alt: '', src: URL.createObjectURL(new Blob([data], { type: 'image/webp' })) })
  await image.decode()
  return image
}
