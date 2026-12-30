// A headless Chrome page for the tools. No packages.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const sleep = ms => new Promise(r => setTimeout(r, ms))
export async function open(url, { width = 1600, height = 900, scale = 1, ready, wait = 120000 }) {
  const profile = mkdtempSync(join(tmpdir(), 'lp-')), problems = new Set()
  const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore' })
  let socket
  // If this script is stopped or crashes, the browser must not stay behind.
  const last = () => {
    try { chrome.kill('SIGKILL') } catch {}
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400) // let its helpers finish, or they write the folder back
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } catch {}
  }
  const stop = () => process.exit(130)
  process.on('exit', last); for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, stop)
  const close = async () => {
    process.off('exit', last); for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.off(signal, stop)
    socket?.close(); const gone = new Promise(r => chrome.once('exit', r)); chrome.kill(); await Promise.race([gone, sleep(3000)])
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } catch {}
  }
  try {
    const file = join(profile, 'DevToolsActivePort')
    for (let i = 0; i < 300 && !existsSync(file); i++) await sleep(100)
    await sleep(150)
    const tabs = await (await fetch(`http://127.0.0.1:${readFileSync(file, 'utf8').split('\n')[0]}/json`)).json()
    socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl)
    await new Promise((ok, no) => { socket.onopen = ok; socket.onerror = no })
    let id = 0; const waiting = new Map()
    socket.onmessage = ({ data }) => {
      const m = JSON.parse(data)
      if (m.id) { const [ok, no] = waiting.get(m.id); waiting.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result) }
      else if (m.method === 'Runtime.exceptionThrown') problems.add(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
      else if (m.method === 'Runtime.consoleAPICalled' && /error|warning/.test(m.params.type)) problems.add(m.params.args.map(a => a.description ?? a.value).join(' '))
    }
    const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, [ok, no]); socket.send(JSON.stringify({ id, method, params })) })
    const run = async expression => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
      return r.result.value
    }
    await send('Runtime.enable'); await send('Page.enable')
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: width < 768 })
    await send('Page.navigate', { url })
    const began = Date.now()
    for (;;) {
      const state = await run(`window.failed ? 'failed: ' + window.failed : ${ready} ? 'ready' : ''`).catch(() => '')
      if (state === 'ready') break
      if (state) throw new Error(state)
      if (Date.now() - began > wait) throw new Error('Timed out after ' + wait / 1000 + ' s')
      await sleep(100)
    }
    const shot = async (out, clip) => writeFileSync(out, Buffer.from((await send('Page.captureScreenshot', { format: 'png', ...(clip && { clip }) })).data, 'base64'))
    return { run, shot, send, problems, close }
  } catch (error) { await close(); throw error }
}
