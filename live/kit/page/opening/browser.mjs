// For the tools only: a small web server that behaves like GitHub Pages, and a headless Chrome. No packages.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, normalize, sep } from 'node:path'
import { gzipSync } from 'node:zlib'

const sleep = (ms, then) => new Promise(done => setTimeout(done, ms, then))
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.gz': 'application/gzip'
}

/**
 * Serves a folder on this computer only. state.fresh: seconds a browser may reuse a file (GitHub says 600).
 * state.fail(path): a status to answer with instead. state.sent counts bytes, state.asked lists what was asked for.
 */
export async function serve(root, state = {}) {
  Object.assign(state, { fresh: state.fresh ?? 600, sent: 0, asked: [] })
  const server = createServer(async (request, answer) => {
    let path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname)).replaceAll(sep, '/')
    if (path.endsWith('/')) path += 'index.html'
    state.asked.push(path)
    const status = state.fail?.(path)
    if (status) {
      answer.writeHead(status)
      return answer.end()
    }
    let body
    try { body = await readFile(join(root, path)) } catch {
      answer.writeHead(404)
      return answer.end()
    }
    const type = TYPES[extname(path)] ?? 'application/octet-stream'
    const head = { 'content-type': type, 'cache-control': 'max-age=' + state.fresh, etag: '"' + createHash('sha1').update(body).digest('hex').slice(0, 16) + '"' }
    if (request.headers['if-none-match'] === head.etag) {
      answer.writeHead(304, head)
      return answer.end()
    }
    if (/text|json|svg/.test(type) && /gzip/.test(request.headers['accept-encoding'] ?? '')) {
      body = gzipSync(body)
      head['content-encoding'] = 'gzip'
    }
    state.sent += body.length
    answer.writeHead(200, { ...head, 'content-length': body.length })
    answer.end(body)
  })
  await new Promise((done, failed) => server.once('error', failed).listen(state.port ?? 0, '127.0.0.1', done))
  return { url: `http://127.0.0.1:${server.address().port}/`, state, close: () => { server.closeAllConnections(); server.close() } }
}

export const chromePath = () => [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(path => path && existsSync(path))

/** A fresh browser, as on a first visit. mbit and cpu slow it down. before: a script that runs ahead of every page. patience: how long one answer may take */
export async function browser({ width = 1600, height = 900, touch = false, mbit = 0, wait = 40, cpu = 1, calm = false, flags = [], before = '', patience = 180000 } = {}) {
  const path = chromePath()
  if (!path) throw Error('Chrome was not found. Set CHROME to its path')
  const profile = mkdtempSync(join(tmpdir(), 'opening-'))
  const chrome = spawn(path, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--mute-audio', `--window-size=${width},${height}`, ...process.env.CI ? ['--no-sandbox', '--enable-unsafe-swiftshader'] : [], ...flags, 'about:blank'], { stdio: 'ignore' })
  const tidy = () => { try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } catch { /* the system clears its temporary folder */ } }
  // if this script is stopped or crashes, the browser must not stay behind
  const last = () => {
    chrome.kill('SIGKILL')
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400)
    tidy()
  }
  const stop = () => process.exit(130)
  process.on('exit', last)
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, stop)
  let socket
  const close = async () => {
    process.off('exit', last)
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.off(signal, stop)
    socket?.close()
    const gone = new Promise(done => chrome.once('exit', done))
    chrome.kill()
    if (await Promise.race([gone, sleep(3000, 'late')]) === 'late') chrome.kill('SIGKILL') // asked nicely, and it stayed
    tidy()
  }
  try {
    const port = join(profile, 'DevToolsActivePort')
    for (let i = 0; i < 300 && !existsSync(port); i++) await sleep(100)
    await sleep(150)
    const pages = await (await fetch(`http://127.0.0.1:${readFileSync(port, 'utf8').split('\n')[0]}/json`)).json()
    socket = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl)
    await new Promise((done, failed) => {
      socket.onopen = done
      socket.onerror = () => failed(Error('Chrome does not answer'))
    })
    let id = 0
    const waiting = new Map(), problems = new Set(), heard = {}
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data)
      if (message.id) {
        const [done, failed] = waiting.get(message.id) ?? []
        if (!done) return // too late
        waiting.delete(message.id)
        message.error ? failed(Error(message.error.message)) : done(message.result)
      } else if (message.method === 'Runtime.exceptionThrown') problems.add(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text)
      else if (message.method === 'Runtime.consoleAPICalled' && /error|warning/.test(message.params.type)) problems.add(message.params.args.map(arg => arg.description ?? arg.value).join(' '))
      else heard[message.method]?.(message.params)
    }
    const send = (method, params = {}) => new Promise((done, failed) => {
      const late = setTimeout(() => {
        waiting.delete(mine)
        failed(Error(`Chrome stopped answering: ${method} ${String(params.expression ?? params.url ?? '').slice(0, 80)}`))
      }, patience)
      const mine = ++id
      const over = then => answer => {
        clearTimeout(late)
        then(answer)
      }
      waiting.set(mine, [over(done), over(failed)])
      socket.send(JSON.stringify({ id: mine, method, params }))
    })
    const run = async expression => {
      const answer = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
      if (answer.exceptionDetails) throw Error(answer.exceptionDetails.exception?.description ?? answer.exceptionDetails.text)
      return answer.result.value
    }
    /** wait until this is true in the page; false if it never is */
    const until = async (expression, most = 60000) => {
      for (const end = Date.now() + most; Date.now() < end; await sleep(60)) if (await run(`!!(${expression})`).catch(() => false)) return true
      return false
    }
    await send('Runtime.enable')
    await send('Page.enable')
    await send('Network.enable')
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch })
    if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
    if (calm) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    if (cpu > 1) await send('Emulation.setCPUThrottlingRate', { rate: cpu })
    if (before) await send('Page.addScriptToEvaluateOnNewDocument', { source: before })
    const line = (mbit, wait = 40) => send('Network.emulateNetworkConditions', mbit ? { offline: false, latency: wait, downloadThroughput: mbit * 125000, uploadThroughput: 1e6 } : { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
    if (mbit) await line(mbit, wait)
    const shot = async file => writeFileSync(file, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
    return { go: url => send('Page.navigate', { url }), run, until, send, line, shot, problems, close, hear: (method, then) => { heard[method] = then } }
  } catch (error) {
    await close()
    throw error
  }
}
