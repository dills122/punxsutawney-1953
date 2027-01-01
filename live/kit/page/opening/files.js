// Fetches what a painting is made of, and keeps it for the next visit.
// Every file is known by a fingerprint (prepare.mjs lists them), so a kept file is never an outdated one:
// after an update the painting asks for another fingerprint, and only what has changed is fetched.

const nap = ms => new Promise(done => setTimeout(done, ms))

export class Files {
  #list; #base; #ask; #caches; #shelf; #kept; #soon = new Map()

  /**
   * id: names this painting's shelf. Paintings on one address share the browser's storage, so it must be its own.
   * list: what prepare.mjs wrote, { files, folders }. base: the folder they are in.
   * ask and caches stand in for the browser's own in tests.
   */
  constructor({ id, list, base = 'data/', ask = (url, how) => fetch(url, how), caches = globalThis.caches, pauses = [400, 2000] }) {
    this.#list = list
    this.#base = new URL(base, globalThis.document?.baseURI ?? 'http://painting/').href
    this.#ask = ask
    this.#caches = caches
    this.name = 'painting:' + id
    this.pauses = pauses
    this.#kept = this.#look()
  }

  /** the addresses of everything on the shelf. Nothing in here may fail: a browser may refuse to keep things */
  async #look() {
    try {
      if (!this.#caches || !await this.#caches.has(this.name)) return new Set()
      this.#shelf = await this.#caches.open(this.name)
      return new Set((await this.#shelf.keys()).map(request => request.url))
    } catch { return new Set() }
  }

  #print(name) {
    const { files, folders } = this.#list
    return files[name] ?? folders[name.slice(0, name.indexOf('/') + 1)]
  }

  address(name) {
    const print = this.#print(name)
    return this.#base + name + (print ? '?v=' + print : '')
  }

  /** whether all of these are here from an earlier visit */
  async kept(names) {
    const shelf = await this.#kept
    return names.length > 0 && names.every(name => shelf.has(this.address(name)))
  }

  /** ask for files now that are sure to be wanted later. Settles when they have all come or failed, and never throws */
  ahead(names, priority = 'auto') {
    return Promise.allSettled(names.map(name => {
      if (!this.#soon.has(name)) {
        const coming = this.#bring(name, priority)
        coming.catch(() => {}) // whoever takes it hears about it
        this.#soon.set(name, coming)
      }
      return this.#soon.get(name)
    }))
  }

  /** a file as an ArrayBuffer. One that was asked for ahead is handed over once, so that nothing large stays in memory */
  get(name, priority = 'auto') {
    const coming = this.#soon.get(name) ?? this.#bring(name, priority)
    this.#soon.delete(name)
    return coming
  }

  async json(name) { return JSON.parse(new TextDecoder().decode(await this.get(name))) }

  /** a long list of numbers. It travels squeezed, as name.gz; a browser that cannot open that gets the plain one */
  async numbers(name) {
    try {
      const data = await this.get(name + '.gz')
      const [a, b] = new Uint8Array(data, 0, 2)
      if (a !== 0x1f || b !== 0x8b) return data // a server may have unpacked it on the way
      return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    } catch (error) {
      if (!(name in this.#list.files)) throw error
      return this.get(name)
    }
  }

  async #bring(name, priority) {
    const url = this.address(name)
    if ((await this.#kept).has(url)) {
      try {
        const hit = await this.#shelf.match(url)
        if (hit) return await hit.arrayBuffer()
      } catch { /* then from the server */ }
    }
    for (let tries = 0; ; tries++) {
      let gone = false
      try {
        const answer = await this.#ask(url, { priority })
        if (answer.ok) return await answer.arrayBuffer()
        gone = answer.status === 404 || answer.status === 410
      } catch { /* the line dropped: ask again */ }
      if (gone || tries >= this.pauses.length) throw Error(name + ' did not arrive')
      await nap(this.pauses[tries])
    }
  }

  /**
   * Keep these for the next visit. Call it when the painting has opened and nobody is waiting: the browser still has
   * the files it has just fetched, so this costs no download. Anything whose fingerprint does not fit is not kept,
   * such as the sign-in page some networks send in place of a file. What the painting no longer uses is thrown out.
   */
  async remember(names) {
    try {
      if (!this.#caches || !globalThis.crypto?.subtle) return 0
      const shelf = this.#shelf ??= await this.#caches.open(this.name)
      const there = new Set((await shelf.keys()).map(request => request.url))
      for (const url of there) if (!this.#current(url)) await shelf.delete(url)
      let n = 0
      for (const name of names) {
        const print = this.#list.files[name]
        const url = this.address(name)
        if (there.has(url)) { n++; continue }
        try {
          const answer = await this.#ask(url, { cache: 'force-cache', priority: 'low' })
          if (!answer.ok) continue
          const data = await answer.arrayBuffer()
          if (print && await fingerprint(data) !== print) continue
          if (!print && /text\/html/.test(answer.headers.get('content-type') ?? '')) continue
          await shelf.put(url, new Response(data, { headers: { 'content-type': answer.headers.get('content-type') ?? 'application/octet-stream' } }))
          n++
        } catch (error) {
          if (error?.name === 'QuotaExceededError') return n // the browser has no room for more
        }
      }
      return n
    } catch { return 0 }
  }

  #current(url) {
    const [path, print] = url.split('?v=')
    return path.startsWith(this.#base) && !!print && this.#print(path.slice(this.#base.length)) === print
  }
}

/** the first ten letters of a file's SHA-256, the same that prepare.mjs writes */
export async function fingerprint(data) {
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
  return Array.from(sum.subarray(0, 5), byte => byte.toString(16).padStart(2, '0')).join('')
}
